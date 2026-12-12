import * as THREE from 'three';
import type { Game } from '../core/Game';
import type { Stage } from '../core/Stage';
import { WORLDS, type WorldData } from '../data/worlds';
import { getFate } from '../data/fates';
import { createAstronaut, type Astronaut } from '../actors/astronaut';
import { createOrbiter, type Orbiter } from '../actors/orbiter';
import { applyTether, isAdrift, TETHER_LENGTH } from '../physics/eva';
import { EvaHud } from '../ui/hud';
import { makePlanet } from '../world/planet';
import { createStars, glowSprite } from '../world/stars';

const THRUST = 0.5;       // m/s² from the jetpack
const FUEL_SECONDS = 16;  // of full thrust
const REACH = 2.8;        // m: close enough to use the hatch or the antenna
const BLACKOUT = 12;      // s after the suit tears

type Seq =
  | null
  | { kind: 'tear'; t: number; step: number; reeling: boolean }
  | { kind: 'saved'; t: number }
  | { kind: 'drift'; t: number; step: number };

/** Spacewalk outside your ship, above the world you chose. Board the lander when ready. */
export class OrbitStage implements Stage {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(55, 1, 0.1, 20000);
  bloom = 0.35;
  private world: WorldData;
  private ship: Orbiter;
  private astro: Astronaut;
  private hud!: EvaHud;
  readonly pos = new THREE.Vector3(1.2, 5.2, 1.6);
  readonly vel = new THREE.Vector3();
  fuel = 1;
  tethered = true;
  private camYaw = 0.6;
  private camPitch = 0.25;
  private camDist = 9.5;
  private tether: THREE.Line;
  private seq: Seq = null;
  private t = 0;
  private leaving = false;
  private suitOnly: boolean;

  constructor(private game: Game) {
    this.world = WORLDS[game.run?.world ?? 'mars'];
    this.suitOnly = game.run?.method === 'suit';
    this.scene.background = new THREE.Color('#000');
    this.scene.add(createStars(4000, 8000, 3));
    const sunDir = new THREE.Vector3(-0.7, 0.35, 0.6).normalize();
    const sun = new THREE.DirectionalLight('#fff8ee', 2.1);
    sun.position.copy(sunDir).multiplyScalar(60);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = sc.bottom = -20; sc.right = sc.top = 20; sc.near = 1; sc.far = 150;
    this.scene.add(sun, new THREE.AmbientLight('#8090b0', 0.25));
    const sunGlow = glowSprite('#fff2dc', 700, 1.4);
    sunGlow.position.copy(sunDir).multiplyScalar(6000);
    this.scene.add(sunGlow);

    const moon = this.world.id === 'moon';
    const planet = makePlanet({
      radius: 1400, color: this.world.orbit.color, seed: 11, detail: 1024,
      mars: this.world.id === 'mars', craters: moon,
      atmosphere: this.world.surfaceDensity > 0 ? '#ff9a62' : undefined, atmosphereScale: 1.02,
    });
    planet.position.set(0, -1560, -500);
    planet.rotation.set(0.3, 0, 0.9);
    this.planet = planet;
    this.scene.add(planet);

    this.ship = createOrbiter();
    this.scene.add(this.ship.root);

    this.astro = createAstronaut();
    this.astro.animate(0.4, 0.3);
    this.scene.add(this.astro.root);

    this.tether = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#f2c14e' }));
    this.tether.frustumCulled = false;
    this.scene.add(this.tether);
  }
  private planet: THREE.Group;

  enter(): void {
    this.hud = new EvaHud(document.getElementById('ui')!);
    this.game.ui.help('<kbd>W A S D</kbd> fly · <kbd>Space</kbd> up · <kbd>C</kbd> down · drag to look · <kbd>T</kbd> tether (at the hatch)');
    this.game.ui.caption(`Spacewalk above ${this.world.name}. Press <kbd>E</kbd> at the hatch when you are ready to go down, or look around first.`, 'subtitle');
    setTimeout(() => { if (!this.seq) this.game.ui.caption(null); }, 5000);
    this.game.sfx.breath(true);
  }

  private get distToHatch(): number {
    return this.pos.distanceTo(this.ship.hatch);
  }

  update(dt: number): void {
    this.t += dt;
    const input = this.game.input;
    const canAct = !this.seq || this.seq.kind === 'tear';

    // Jetpack: no friction, so whatever speed you build up you keep.
    const reeling = this.seq?.kind === 'tear' && this.seq.reeling;
    if (canAct && !reeling) {
      const fwd = (input.isDown('KeyW', 'ArrowUp') ? 1 : 0) - (input.isDown('KeyS', 'ArrowDown') ? 1 : 0);
      const side = (input.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (input.isDown('KeyA', 'ArrowLeft') ? 1 : 0);
      const up = (input.isDown('Space') ? 1 : 0) - (input.isDown('KeyC', 'ShiftLeft') ? 1 : 0);
      if ((fwd || side || up) && this.fuel > 0) {
        const f = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
        const r = new THREE.Vector3(-f.z, 0, f.x);
        const a = f.multiplyScalar(fwd).add(r.multiplyScalar(side)).add(new THREE.Vector3(0, up, 0)).normalize().multiplyScalar(THRUST);
        this.vel.addScaledVector(a, dt);
        this.fuel = Math.max(0, this.fuel - dt / FUEL_SECONDS);
        this.game.sfx.rocket(0.25);
      } else {
        this.game.sfx.rocket(0);
      }
    }
    this.pos.addScaledVector(this.vel, dt);
    this.collideWithShip();
    if (this.tethered) applyTether(this.pos, this.vel, this.ship.hatch, TETHER_LENGTH);

    if (canAct) this.interact();
    if (!this.seq && isAdrift(this.pos, this.vel, this.ship.hatch, this.fuel, this.tethered)) this.startDrift();
    this.runSeq(dt);

    // Astronaut faces where the camera looks, and tumbles gently.
    this.astro.root.position.copy(this.pos).add(new THREE.Vector3(0, -1, 0));
    this.astro.root.rotation.set(Math.sin(this.t * 0.4) * 0.08, this.camYaw + Math.PI, Math.sin(this.t * 0.3) * 0.06);
    const tp = this.tether.geometry.attributes.position as THREE.BufferAttribute;
    tp.setXYZ(0, this.ship.hatch.x, this.ship.hatch.y, this.ship.hatch.z);
    tp.setXYZ(1, this.pos.x, this.pos.y - 0.1, this.pos.z);
    tp.needsUpdate = true;
    this.tether.visible = this.tethered;
    const blink = Math.sin(this.t * 6) > 0;
    this.ship.warningLight.visible = blink;
    this.planet.rotation.y += dt * 0.004;

    this.updateCamera(input);
    this.hud.update({
      pressure: this.seq?.kind === 'tear' ? 'LEAK' : 'Sealed',
      o2: this.seq?.kind === 'tear' ? Math.max(0, 96 - this.seq.t * 8) : 96,
      tethered: this.tethered, dist: this.distToHatch, speed: this.vel.length(), fuel: this.fuel,
    });
  }

  private collideWithShip(): void {
    // Keep out of the habitat cylinder (radius 1.8 along X) and the airlock.
    const p = this.pos;
    if (Math.abs(p.x) < 4.7) {
      const r = Math.hypot(p.y, p.z);
      if (r < 2.3 && r > 0) {
        p.y *= 2.3 / r; p.z *= 2.3 / r;
        const n = new THREE.Vector3(0, p.y, p.z).normalize();
        const inward = this.vel.dot(n);
        if (inward < 0) this.vel.addScaledVector(n, -inward);
      }
    }
  }

  private interact(): void {
    const input = this.game.input;
    const atHatch = this.distToHatch < REACH;
    const atAntenna = this.pos.distanceTo(this.ship.antenna) < REACH;
    const prompts: string[] = [];
    if (atHatch) {
      prompts.push(this.seq?.kind === 'tear' ? '<kbd>E</kbd> Get inside and close the hatch!' : this.suitOnly ? `<kbd>E</kbd> Push off and dive towards ${this.world.name}` : '<kbd>E</kbd> Go inside and board the lander');
      if (!this.seq) prompts.push(this.tethered ? '<kbd>T</kbd> Unclip your tether' : '<kbd>T</kbd> Clip your tether');
      if (input.wasPressed('KeyE')) {
        if (this.seq?.kind === 'tear') this.save();
        else this.board();
        return;
      }
      if (!this.seq && input.wasPressed('KeyT')) {
        this.tethered = !this.tethered;
        this.game.sfx.click();
        this.game.ui.caption(this.tethered ? 'Tether clipped.' : 'Tether unclipped. Nothing connects you to the ship now.', 'subtitle');
      }
    } else if (atAntenna && !this.seq) {
      prompts.push('<kbd>E</kbd> Fix the broken antenna');
      if (input.wasPressed('KeyE')) this.startTear();
    }
    this.hud.prompt(prompts.length ? prompts.join('&nbsp;&nbsp;·&nbsp;&nbsp;') : null);
  }

  private board(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.game.sfx.click();
    void this.game.goto(this.world.surfaceDensity > 0 ? 'entry' : 'descent');
  }

  private startTear(): void {
    this.seq = { kind: 'tear', t: 0, step: -1, reeling: false };
    this.game.sfx.alarm(true);
    this.game.sfx.whoosh();
    this.game.ui.caption(getFate('space-suit-tear').timeline[0].text + ' Get back to the hatch!', 'subtitle');
  }

  private save(): void {
    if (this.seq?.kind !== 'tear') return;
    this.seq = { kind: 'saved', t: 0 };
    this.game.sfx.alarm(false);
    this.game.sfx.heartbeat(false);
    this.game.ui.caption('The hatch seals and the airlock fills with air. You can breathe again.', 'subtitle');
    this.game.fate('space-saved-90s');
  }

  private startDrift(): void {
    this.seq = { kind: 'drift', t: 0, step: -1 };
    this.hud.prompt(null);
    this.game.ui.help(null);
    this.game.sfx.rocket(0);
  }

  private runSeq(dt: number): void {
    const s = this.seq;
    if (!s) return;
    s.t += dt;
    const fx = this.game.fx;
    if (s.kind === 'tear') {
      const k = Math.min(1, s.t / BLACKOUT);
      fx.set({ tunnel: k * 0.95, blur: k * 3, desat: k * 0.7, red: 0.25 + 0.25 * Math.sin(s.t * 8) });
      this.game.sfx.muffle(k * 0.9);
      if (s.t > 4 && s.step < 1) { s.step = 1; this.game.sfx.heartbeat(true, 125); }
      if (s.t >= BLACKOUT && !s.reeling) {
        if (this.tethered) {
          s.reeling = true;
          this.game.ui.caption('You black out. Your crewmate hauls you in by your tether…', 'subtitle');
        } else {
          fx.set({ black: 1 });
          this.end('space-suit-tear');
          return;
        }
      }
      if (s.reeling) {
        // Pulled hand over hand back to the hatch.
        this.vel.set(0, 0, 0);
        this.pos.lerp(this.ship.hatch, Math.min(1, dt * 0.9));
        fx.set({ black: 0.85 });
        if (this.distToHatch < 1) this.save();
      }
    } else if (s.kind === 'saved') {
      fx.set({ tunnel: Math.max(0, 0.95 - s.t * 0.5), blur: Math.max(0, 3 - s.t * 2), desat: Math.max(0, 0.7 - s.t * 0.4), red: 0, black: Math.max(0, 0.85 - s.t * 0.6) });
      this.game.sfx.muffle(Math.max(0, 0.9 - s.t * 0.5));
      if (s.t > 3.5) this.board();
    } else if (s.kind === 'drift') {
      const lines = getFate('space-drift').timeline;
      const step = [0, 3, 6].filter((x) => s.t >= x).length - 1;
      if (step !== s.step) {
        s.step = step;
        if (lines[step]) this.game.ui.caption(lines[step].text, 'subtitle');
      }
      this.vel.setLength(Math.max(this.vel.length(), 1.5));
      this.camDist = Math.min(60, this.camDist + dt * 6);
      fx.set({ black: Math.max(0, (s.t - 8) / 2) });
      if (s.t > 10.2) this.end('space-drift');
    }
  }

  private ended = false;
  private end(fate: string): void {
    if (this.ended) return;
    this.ended = true;
    this.game.fate(fate);
  }

  private updateCamera(input: Game['input']): void {
    const drag = input.takeDrag();
    this.camYaw -= drag.x * 0.005;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + drag.y * 0.004, -1.2, 1.2);
    if (this.seq?.kind !== 'drift') this.camDist = THREE.MathUtils.clamp(this.camDist * (1 + input.takeWheel() * 0.1), 3, 20);
    const cp = Math.cos(this.camPitch);
    this.camera.position.set(
      this.pos.x + Math.sin(this.camYaw) * cp * this.camDist,
      this.pos.y + Math.sin(this.camPitch) * this.camDist,
      this.pos.z + Math.cos(this.camYaw) * cp * this.camDist,
    );
    this.camera.lookAt(this.seq?.kind === 'drift' ? this.ship.root.position : this.pos);
  }

  exit(): void {
    this.hud?.destroy();
    this.game.sfx.alarm(false);
    this.game.sfx.heartbeat(false);
    this.game.sfx.breath(false);
    this.game.sfx.rocket(0);
  }
}
