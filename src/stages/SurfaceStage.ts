import * as THREE from 'three';
import type { Game } from '../core/Game';
import type { Stage } from '../core/Stage';
import { WORLDS } from '../data/worlds';
import { getFate } from '../data/fates';
import { createAstronaut, type Astronaut } from '../actors/astronaut';
import { createSurfaceLander } from '../actors/lander';
import { SuitHud } from '../ui/hud';
import { MarsLights, MarsSky } from '../world/marsSky';
import { createRocks, createTerrain, heightAt } from '../world/marsTerrain';
import { dotTexture } from '../world/stars';

const G = WORLDS.mars.gravity;
const WALK = 1.7;           // m/s
const JUMP = 2.6;           // m/s take-off: about 0.9 m high on Mars (about 0.35 m on Earth)
const START_MIN = 16 * 60;  // 16:00 local time
const RAD_PER_SOL = 670;    // µSv, Curiosity RAD average
const GARDEN = new THREE.Vector3(13, 0, -9);
const BOUNDS = 150;

type Sequence = null | { kind: 'helmet' | 'storm'; t: number; step: number };

/** Walk around Mars. Try things. */
export class SurfaceStage implements Stage {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, 1, 0.1, 20000);
  bloom = 0.45;
  private sky = new MarsSky();
  private lights: MarsLights;
  private astro: Astronaut;
  private lander = createSurfaceLander();
  private hud!: SuitHud;
  private pos = new THREE.Vector3(2.5, 0, 8);
  private vy = 0;
  private facing = Math.PI;
  private walkPhase = 0;
  private camYaw = 0.25;
  private camPitch = 0.32;
  private camDist = 7.5;
  private minutes = START_MIN;   // Mars local time, minutes since midnight of day 1
  private radiation = 0;
  private power = 0.86;
  private seq: Sequence = null;
  private sunsetSeen = false;
  private gardenPlanted = false;
  private sprouts = new THREE.Group();
  private lamp: THREE.SpotLight;
  private landerLight: THREE.PointLight;
  private dust: THREE.Points;
  private droppedHelmet: THREE.Object3D | null = null;
  private stormDays = 0;
  private tmp = new THREE.Vector3();

  constructor(private game: Game) {
    this.scene.add(this.sky.mesh, this.sky.stars);
    this.lights = new MarsLights(this.sky, 24);
    this.scene.add(this.lights.sun, this.lights.sun.target, this.lights.hemi);
    this.scene.fog = new THREE.FogExp2(this.sky.horizonColor(), 0.0011);

    this.scene.add(createTerrain(380, 250));
    const mid = createTerrain(3200, 260);
    mid.position.y = -0.6;
    mid.receiveShadow = false;
    this.scene.add(mid);
    this.scene.add(createRocks(1100, 175, 77, [{ x: 0, z: 0, r: 7 }, { x: GARDEN.x, z: GARDEN.z, r: 5 }, { x: 2.5, z: 8, r: 3 }]));

    this.lander.root.position.y = heightAt(0, 0);
    this.lander.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.scene.add(this.lander.root);
    this.landerLight = new THREE.PointLight('#ffe2b8', 0, 30, 1.5);
    this.landerLight.position.set(0, 5.5, 4.5);
    this.scene.add(this.landerLight);

    this.scene.add(this.buildGarden());

    this.astro = createAstronaut();
    this.scene.add(this.astro.root);
    this.lamp = new THREE.SpotLight('#fff4e0', 0, 30, 0.5, 0.6, 1.2);
    this.lamp.position.set(0, 1.75, -0.2);
    this.lamp.target.position.set(0, 0.5, -6);
    this.astro.root.add(this.lamp, this.lamp.target);

    const n = 1800;
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 80, Math.random() * 25, (Math.random() - 0.5) * 80], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.dust = new THREE.Points(g, new THREE.PointsMaterial({ color: '#a8683c', size: 0.5, map: dotTexture(), transparent: true, opacity: 0, depthWrite: false }));
    this.dust.frustumCulled = false;
    this.scene.add(this.dust);
  }

  private buildGarden(): THREE.Group {
    const g = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#f4f1ea', transparent: true, opacity: 0.35, roughness: 0.3, side: THREE.DoubleSide, depthWrite: false }),
    );
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.08, 8, 48), new THREE.MeshStandardMaterial({ color: '#c9ccd2' }));
    ring.rotation.x = Math.PI / 2;
    const tray = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 1.1), new THREE.MeshStandardMaterial({ color: '#8d8f95', metalness: 0.4 }));
    tray.position.y = 0.15;
    const soil = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.05, 0.95), new THREE.MeshStandardMaterial({ color: '#8a3f1f', roughness: 1 }));
    soil.position.y = 0.31;
    tray.castShadow = true;
    this.sprouts.visible = false;
    for (let i = 0; i < 10; i++) {
      const s = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 5), new THREE.MeshStandardMaterial({ color: '#5f9a3a' }));
      s.position.set(-0.85 + (i % 5) * 0.42, 0.42, i < 5 ? -0.22 : 0.22);
      this.sprouts.add(s);
    }
    g.add(dome, ring, tray, soil, this.sprouts);
    g.position.set(GARDEN.x, heightAt(GARDEN.x, GARDEN.z), GARDEN.z);
    return g;
  }

  enter(): void {
    this.hud = new SuitHud(document.getElementById('ui')!);
    this.game.ui.help('<kbd>W A S D</kbd> walk · <kbd>Space</kbd> jump · drag to look · hold <kbd>T</kbd> to wait · <kbd>H</kbd> take off helmet');
    this.game.ui.caption('You are on Mars. Look around, and try things.', 'subtitle');
    setTimeout(() => { if (!this.seq) this.game.ui.caption(null); }, 4000);
    this.pos.y = heightAt(this.pos.x, this.pos.z);
  }

  // ---------- Time of day ----------
  private get hour(): number {
    return (this.minutes / 60) % 24;
  }
  private get day(): number {
    return Math.floor(this.minutes / 1440) + 1;
  }
  private sunElevation(): number {
    return THREE.MathUtils.degToRad(55) * Math.sin((2 * Math.PI * (this.hour - 6)) / 24);
  }

  update(dt: number): void {
    const input = this.game.input;
    const sfx = this.game.sfx;
    const busy = this.seq !== null;

    // Time passes slowly, or fast while T is held (faster still at night).
    let rate = 20;
    if (!busy && input.isDown('KeyT')) rate = this.sky.daylight > 0.3 ? 600 : 3000;
    if (this.seq?.kind === 'storm') rate = 0;
    const gameSec = dt * rate;
    this.minutes += gameSec / 60;
    this.radiation += RAD_PER_SOL * (gameSec / 86400);
    this.hud.timescale(rate > 20 ? rate : null);

    this.sky.setSun(this.sunElevation(), 0.25);
    const daylight = this.sky.daylight;
    if (!this.seq || this.seq.kind !== 'storm') {
      this.power = THREE.MathUtils.clamp(this.power + (daylight > 0.3 ? 0.02 : -0.018) * (gameSec / 3600), 0.15, 1);
    }

    // The blue sunset.
    const elevDeg = THREE.MathUtils.radToDeg(this.sunElevation());
    if (!this.sunsetSeen && elevDeg < 4 && elevDeg > -1 && this.hour > 12) {
      this.sunsetSeen = true;
      this.game.fate('mars-blue-sunset');
    }
    // Keep waiting into the next morning and a dust storm arrives.
    if (!this.seq && this.day >= 2 && this.hour >= 8) this.startSequence('storm');

    if (!busy) this.move(dt);
    if (!busy) this.interact();
    if (this.seq) this.runSequence(dt);

    // Lights that come on in the dark.
    const dark = 1 - daylight;
    this.lamp.intensity = dark > 0.5 ? 40 * (1 - (this.seq?.kind === 'storm' ? this.seq.t / 9 : 0)) : 0;
    this.landerLight.intensity = dark > 0.5 && this.power > 0.2 ? 5 : 0;

    // Camera.
    const drag = input.takeDrag();
    this.camYaw -= drag.x * 0.005;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + drag.y * 0.004, -0.15, 1.2);
    this.camDist = THREE.MathUtils.clamp(this.camDist * (1 + input.takeWheel() * 0.1), 3, 16);
    const target = this.tmp.set(this.pos.x, this.pos.y + 1.5, this.pos.z);
    if (this.seq?.kind === 'helmet') {
      // Close up from the front while it happens.
      const k = Math.min(1, this.seq.t / 2);
      const fx = this.pos.x - Math.sin(this.facing) * 2.4, fz = this.pos.z - Math.cos(this.facing) * 2.4;
      this.camera.position.lerp(new THREE.Vector3(fx, this.pos.y + 1.7, fz), k * 0.08 + 0.02);
      this.camera.lookAt(this.pos.x, this.pos.y + 1.3 - Math.min(1, this.seq.t / 10) * 0.8, this.pos.z);
    } else {
      const cp = Math.cos(this.camPitch);
      this.camera.position.set(
        target.x + Math.sin(this.camYaw) * cp * this.camDist,
        target.y + Math.sin(this.camPitch) * this.camDist,
        target.z + Math.cos(this.camYaw) * cp * this.camDist,
      );
      const minY = heightAt(this.camera.position.x, this.camera.position.z) + 0.4;
      if (this.camera.position.y < minY) this.camera.position.y = minY;
      this.camera.lookAt(target);
    }

    this.sky.mesh.position.copy(this.camera.position);
    this.sky.stars.position.copy(this.camera.position);
    this.sky.update();
    this.lights.update(this.pos);
    (this.scene.fog as THREE.FogExp2).color.copy(this.sky.horizonColor());
    (this.scene.fog as THREE.FogExp2).density = 0.0011 + this.sky.storm * 0.045;
    this.updateDust(dt);

    sfx.wind(0.12 + this.sky.storm * 0.8, 1600 - this.sky.storm * 900);
    this.hud.update({
      clock: `Sol ${this.day + Math.floor(this.stormDays)} · ${String(Math.floor(this.hour)).padStart(2, '0')}:${String(Math.floor(this.minutes % 60)).padStart(2, '0')}`,
      outsideC: THREE.MathUtils.lerp(-78, -15, daylight) - this.sky.storm * 5,
      pressure: this.seq?.kind === 'helmet' ? 'NONE' : 'Sealed',
      o2: this.seq?.kind === 'helmet' ? Math.max(0, 96 - this.seq.t * 30) : 96,
      radUsv: this.radiation,
      power: this.power,
    });
  }

  private move(dt: number): void {
    const input = this.game.input;
    const fwd = (input.isDown('KeyW', 'ArrowUp') ? 1 : 0) - (input.isDown('KeyS', 'ArrowDown') ? 1 : 0);
    const side = (input.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (input.isDown('KeyA', 'ArrowLeft') ? 1 : 0);
    const moving = fwd !== 0 || side !== 0;
    if (moving) {
      const fx = -Math.sin(this.camYaw), fz = -Math.cos(this.camYaw);
      const rx = -fz, rz = fx;
      let mx = fx * fwd + rx * side, mz = fz * fwd + rz * side;
      const len = Math.hypot(mx, mz);
      mx /= len; mz /= len;
      this.pos.x += mx * WALK * dt;
      this.pos.z += mz * WALK * dt;
      const want = Math.atan2(-mx, -mz);
      let d = want - this.facing;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.facing += d * Math.min(1, dt * 8);
    }
    // Stay out of the lander and near it.
    const r = Math.hypot(this.pos.x, this.pos.z);
    if (r < 2.3) { this.pos.x *= 2.3 / r; this.pos.z *= 2.3 / r; }
    if (r > BOUNDS) { this.pos.x *= BOUNDS / r; this.pos.z *= BOUNDS / r; }

    const ground = heightAt(this.pos.x, this.pos.z);
    if (input.wasPressed('Space') && this.pos.y <= ground + 0.01) {
      this.vy = JUMP;
      this.game.sfx.whoosh();
    }
    this.vy -= G * dt;
    this.pos.y += this.vy * dt;
    if (this.pos.y <= ground) { this.pos.y = ground; this.vy = 0; }
    const airborne = this.pos.y > ground + 0.02;

    this.walkPhase += dt * (moving ? 6 : 0);
    this.astro.animate(this.walkPhase, moving && !airborne ? 1 : airborne ? 0.4 : 0);
    this.astro.root.position.copy(this.pos);
    this.astro.root.rotation.y = this.facing;
  }

  private dosimeterPos(): THREE.Vector3 {
    return this.lander.dosimeter.getWorldPosition(new THREE.Vector3());
  }

  private interact(): void {
    const input = this.game.input;
    const dGarden = Math.hypot(this.pos.x - GARDEN.x, this.pos.z - GARDEN.z);
    const dDos = this.dosimeterPos().setY(this.pos.y).distanceTo(this.pos);
    const dLander = Math.hypot(this.pos.x, this.pos.z);
    const prompts: string[] = [];
    if (dGarden < 3.8 && !this.gardenPlanted) {
      prompts.push('<kbd>E</kbd> Plant potatoes in the Martian soil');
      if (input.wasPressed('KeyE')) {
        this.gardenPlanted = true;
        this.sprouts.visible = true;
        this.game.fate('mars-toxic-garden');
      }
    } else if (dDos < 2.8) {
      prompts.push('<kbd>E</kbd> Read the radiation dosimeter');
      if (input.wasPressed('KeyE')) this.game.fate('mars-slow-dose');
    }
    if (dLander < 4.5) {
      prompts.push('<kbd>R</kbd> Climb back in and return to orbit');
      if (input.wasPressed('KeyR')) { this.game.completeRun(); return; }
    }
    this.hud.prompt(prompts.length ? prompts.join('&nbsp;&nbsp;·&nbsp;&nbsp;') : null);
    if (input.wasPressed('KeyH')) this.startSequence('helmet');
  }

  private startSequence(kind: 'helmet' | 'storm'): void {
    if (this.seq) return;
    this.seq = { kind, t: 0, step: -1 };
    this.hud.prompt(null);
    this.game.ui.help(null);
    if (kind === 'helmet') {
      this.astro.setHelmetOn(false);
      const h = this.astro.helmet.clone();
      this.astro.helmet.getWorldPosition(h.position);
      h.visible = true;
      this.scene.add(h);
      this.droppedHelmet = h;
      this.game.sfx.alarm(true);
      this.game.sfx.whoosh();
    } else {
      this.game.sfx.alarm(false);
    }
  }

  private runSequence(dt: number): void {
    const s = this.seq!;
    s.t += dt;
    const fx = this.game.fx;
    const sfx = this.game.sfx;
    if (s.kind === 'helmet') {
      const lines = getFate('mars-helmet-off').timeline;
      const at = [0, 3, 6.5, 9.5];
      const step = at.filter((x) => s.t >= x).length - 1;
      if (step !== s.step) {
        s.step = step;
        if (lines[step]) this.game.ui.caption(lines[step].text, 'subtitle');
        if (step === 0) sfx.breath(true);
        if (step === 1) { sfx.heartbeat(true, 120); }
        if (step === 2) { sfx.alarm(false); sfx.breath(false); }
      }
      const k = s.t / 12;
      fx.set({ tunnel: Math.min(1, k * 1.15), blur: Math.min(4, k * 5), desat: Math.min(0.85, k), red: s.t < 6 ? 0.3 + 0.3 * Math.sin(s.t * 8) : 0, black: Math.max(0, (s.t - 9) / 3) });
      sfx.muffle(Math.min(0.95, k * 1.1));
      // A gentle collapse: kneel, then lie down.
      const c = THREE.MathUtils.smoothstep(s.t, 6, 10.5);
      this.astro.root.rotation.x = -c * 1.35;
      this.astro.root.position.y = this.pos.y + 0.25 * c;
      this.astro.animate(0, 0);
      if (this.droppedHelmet) {
        const hp = this.droppedHelmet.position;
        const ground = heightAt(hp.x, hp.z) + 0.24;
        if (hp.y > ground) hp.y = Math.max(ground, hp.y - dt * 2.5);
        hp.x += dt * 0.3;
      }
      if (s.t > 12.2) this.end('mars-helmet-off');
    } else {
      // Dust storm: days pass in seconds.
      const lines = getFate('mars-dust-storm').timeline;
      const at = [0, 3.5, 7];
      const step = at.filter((x) => s.t >= x).length - 1;
      if (step !== s.step) {
        s.step = step;
        if (lines[step]) this.game.ui.caption(`<b>${lines[step].t}.</b> ${lines[step].text}`, 'subtitle');
        if (step === 2) sfx.heartbeat(true, 60);
      }
      this.sky.storm = Math.min(1, s.t / 3);
      this.power = Math.max(0, 0.6 * (1 - s.t / 7));
      // Days pass in seconds, matching the captions (day 1, day 3, day 10). The light stays a murky day: no strobing.
      this.stormDays = s.t < 3.5 ? (s.t / 3.5) * 2 : s.t < 7 ? 2 + ((s.t - 3.5) / 3.5) * 7 : 9;
      fx.set({ frost: THREE.MathUtils.clamp((s.t - 6) / 4, 0, 1), desat: THREE.MathUtils.clamp((s.t - 6) / 5, 0, 0.6), black: Math.max(0, (s.t - 10) / 2) });
      if (s.t > 12.2) this.end('mars-dust-storm');
    }
  }

  private ended = false;
  private end(fate: string): void {
    if (this.ended) return;
    this.ended = true;
    this.game.fate(fate);
  }

  private updateDust(dt: number): void {
    const mat = this.dust.material as THREE.PointsMaterial;
    mat.opacity = this.sky.storm * 0.8;
    this.dust.visible = this.sky.storm > 0.01;
    if (!this.dust.visible) return;
    const p = this.dust.geometry.attributes.position as THREE.BufferAttribute;
    const c = this.camera.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i) + dt * 18, z = p.getZ(i) + dt * 6;
      if (x - c.x > 40) x -= 80;
      if (x - c.x < -40) x += 80;
      if (z - c.z > 40) z -= 80;
      if (z - c.z < -40) z += 80;
      let y = p.getY(i) + dt * 1.5;
      if (y > c.y + 15) y -= 25;
      if (y < c.y - 10) y += 25;
      p.setXYZ(i, x, y, z);
    }
    p.needsUpdate = true;
  }

  exit(): void {
    this.hud?.destroy();
    this.game.sfx.alarm(false);
    this.game.sfx.heartbeat(false);
    this.game.sfx.breath(false);
  }
}
