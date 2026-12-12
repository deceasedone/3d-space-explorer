import * as THREE from 'three';
import type { Game } from '../core/Game';
import type { Stage } from '../core/Stage';
import { WORLDS, type WorldData, type WorldId } from '../data/worlds';
import { createDescentLander, type DescentLander } from '../actors/lander';
import { MARS_LANDER, stepDescent, type DescentConfig, type DescentState } from '../physics/descent';
import { density } from '../physics/atmosphere';
import { landingFate } from '../rules/fateRules';
import { getFate } from '../data/fates';
import { DescentHud } from '../ui/hud';
import { MarsEnv, MoonEnv, type Env } from '../world/env';
import { dotTexture } from '../world/stars';

/** How a world's descent starts and runs. */
interface DescentProfile {
  world: WorldData;
  start: DescentState;
  lander: DescentConfig;
  timeScale(alt: number): number;
  caption: string;
  touchdownCaption: (v: number) => string;
  makeEnv(scene: THREE.Scene): Env;
}

const MOON_LANDER: DescentConfig = { mass: 1500, bodyCdA: 27, chuteCdA: 218, maxThrust: 1500 * 1.62 * 3, fuelSeconds: 40 };

const PROFILES: Partial<Record<WorldId, DescentProfile>> = {
  mars: {
    world: WORLDS.mars,
    start: { alt: 11000, v: 400, chute: 'stowed', fuel: MARS_LANDER.fuelSeconds, rocketsUsed: false, landed: false },
    lander: MARS_LANDER,
    timeScale: (alt) => (alt > 2000 ? 5 : alt > 400 ? 2.5 : 1),
    caption: 'Heat shield done. Now: slow down before you hit the ground.',
    touchdownCaption: (v) => `Touchdown at ${v.toFixed(1)} m/s. Welcome to Mars.`,
    makeEnv: (scene) => new MarsEnv(scene, { near: [16000, 220], far: [60000, 60], rocks: 0, shadow: 30, farDrop: 60 }),
  },
  moon: {
    world: WORLDS.moon,
    start: { alt: 3000, v: 60, chute: 'stowed', fuel: MOON_LANDER.fuelSeconds, rocketsUsed: false, landed: false },
    lander: MOON_LANDER,
    timeScale: (alt) => (alt > 1000 ? 4 : alt > 300 ? 2 : 1),
    caption: 'Lunar descent: 3 km up and falling. Get down in one piece.',
    touchdownCaption: (v) => `Touchdown at ${v.toFixed(1)} m/s. You are on the Moon.`,
    makeEnv: (scene) => new MoonEnv(scene, { near: [9000, 220], far: [60000, 80], rocks: 0, shadow: 30, farDrop: 30 }),
  },
};

type Phase = 'falling' | 'touchdown' | 'crash';

/** Parachute and landing rockets, from 11 km down to the ground. */
export class DescentStage implements Stage {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(55, 1, 0.5, 20000);
  bloom = 0.5;
  private profile: DescentProfile;
  private env: Env;
  private brake: number;
  private state: DescentState;
  private lander: DescentLander;
  private hud!: DescentHud;
  private phase: Phase = 'falling';
  private phaseT = 0;
  private t = 0;
  private chuteOpenT = -1;
  private loose: { obj: THREE.Object3D; vel: THREE.Vector3; spin: THREE.Vector3 }[] = [];
  private dust: THREE.Points;
  private dustVel: Float32Array;
  private dustLife = 0;
  private camYaw = 0.5;

  constructor(private game: Game) {
    const world = game.run?.world ?? 'mars';
    const profile = PROFILES[world];
    if (!profile) throw new Error(`No descent profile for ${world}`);
    this.profile = profile;
    this.state = { ...profile.start };
    this.brake = profile.lander.maxThrust / profile.lander.mass - profile.world.gravity;
    this.env = profile.makeEnv(this.scene);

    this.lander = createDescentLander();
    // No air, no entry heating: the Moon lander flies without a heat shield.
    if (!this.env.hasAir) this.lander.shield.visible = false;
    this.scene.add(this.lander.root);

    const n = 300;
    this.dustVel = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.dust = new THREE.Points(g, new THREE.PointsMaterial({ color: this.env.dustColor, size: 2.2, map: dotTexture(), transparent: true, opacity: 0, depthWrite: false }));
    this.dust.frustumCulled = false;
    this.scene.add(this.dust);
  }

  enter(): void {
    this.hud = new DescentHud(document.getElementById('ui')!);
    this.game.ui.help('<kbd>P</kbd> parachute · hold <kbd>Space</kbd> rockets · drag to look around');
    this.game.ui.caption(this.profile.caption, 'subtitle');
    setTimeout(() => { if (this.phase === 'falling') this.game.ui.caption(null); }, 4500);
  }

  private timeScale(): number {
    return this.profile.timeScale(this.state.alt);
  }

  private release(obj: THREE.Object3D, vel: THREE.Vector3): void {
    this.scene.attach(obj);
    this.loose.push({ obj, vel, spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2) });
  }

  update(dt: number): void {
    this.t += dt;
    this.phaseT += dt;
    const input = this.game.input;
    const sfx = this.game.sfx;
    const s0 = this.state;

    if (this.phase === 'falling') {
      const deployChute = input.wasPressed('KeyP');
      const thrust = input.isDown('Space') && s0.fuel > 0;
      const scale = this.timeScale();
      let s = s0;
      let left = dt * scale;
      while (left > 1e-6 && !s.landed) {
        const h = Math.min(left, 0.1);
        s = stepDescent(s, { deployChute, thrust: input.isDown('Space') }, h, this.profile.world, this.profile.lander);
        left -= h;
      }
      if (s0.chute === 'stowed' && s.chute === 'open') {
        this.chuteOpenT = this.t;
        this.lander.chute.visible = true;
        if (this.env.hasAir) {
          this.release(this.lander.shield, new THREE.Vector3(0, -25, 0));
          sfx.whoosh();
        } else {
          this.game.ui.caption('The parachute just hangs there. There is no air to fill it.', 'subtitle');
        }
      }
      if (s0.chute === 'open' && s.chute === 'cut') {
        this.release(this.lander.chute, new THREE.Vector3(6, 14, 3));
        if (this.env.hasAir) sfx.whoosh();
      }
      this.state = s;
      this.lander.setThrottle(thrust ? 1 : 0, this.t);
      sfx.rocket(thrust ? 1 : 0);
      this.hud.timescale(scale);
      this.hud.update(s, this.profile.lander.fuelSeconds, s.fuel > 0 ? (s.v * s.v) / (2 * this.brake) : Infinity);
      this.hud.prompt(this.promptFor(s));
      sfx.alarm(s.alt < 400 && s.v > 15);
      // Wind noise needs air: on the Moon the descent is silent apart from the rockets.
      const q = density(this.profile.world, s.alt) * s.v * s.v;
      sfx.wind(Math.min(1, q / 800), 1400);
      if (s.landed) this.land(s);
    }

    // Lander placement and animation.
    const ground = this.env.height(0, 0);
    this.lander.root.position.set(0, ground + this.state.alt + 2.1, 0);
    this.lander.legs.visible = this.state.alt < 600;
    if (this.chuteOpenT >= 0 && this.state.chute === 'open') {
      const k = Math.min(1, (this.t - this.chuteOpenT) / 1.2);
      if (this.env.hasAir) this.lander.chute.scale.set(0.2 + 0.8 * k, 0.4 + 0.6 * k, 0.2 + 0.8 * k);
      else this.lander.chute.scale.set(0.12, 0.3 + 0.3 * k, 0.12); // limp: nothing to inflate it
      this.lander.chute.rotation.y += dt * 0.15;
    }
    const sway = this.state.chute === 'open' && this.env.hasAir ? Math.sin(this.t * 1.3) * 0.05 : 0;
    this.lander.capsule.rotation.z = sway;
    for (const l of this.loose) {
      l.obj.position.addScaledVector(l.vel, dt);
      l.obj.rotation.x += l.spin.x * dt;
      l.obj.rotation.z += l.spin.z * dt;
      l.vel.y -= this.profile.world.gravity * dt * (this.env.hasAir ? 0.5 : 1);
    }
    this.updateDust(dt);

    // Chase camera, drag to orbit.
    const drag = input.takeDrag();
    this.camYaw -= drag.x * 0.005;
    const focus = this.lander.root.position;
    const chute = this.state.chute === 'open' && this.env.hasAir;
    const dist = chute ? 48 : 22;
    this.camera.position.set(focus.x + Math.sin(this.camYaw) * dist, focus.y + (chute ? 14 : 5), focus.z + Math.cos(this.camYaw) * dist);
    const minY = this.env.height(this.camera.position.x, this.camera.position.z) + 1.5;
    if (this.camera.position.y < minY) this.camera.position.y = minY;
    if (this.phase === 'crash' && this.phaseT < 0.5 && !this.game.reducedMotion) this.camera.position.addScalar((Math.random() - 0.5) * 0.8);
    this.camera.lookAt(focus.x, focus.y + (chute ? 7 : 3), focus.z);
    this.env.update(this.camera, focus);

    if (this.phase === 'crash') {
      this.game.fx.set({ black: Math.min(1, this.phaseT / 0.35) });
      if (this.phaseT > 1.3) this.finishCrash();
    } else if (this.phase === 'touchdown' && this.phaseT > 3.2 && !this.leaving) {
      this.leaving = true;
      void this.game.goto('surface');
    }
  }

  private promptFor(s: DescentState): string | null {
    if (!this.env.hasAir && s.chute === 'stowed' && !s.rocketsUsed) return '<kbd>P</kbd> Open the parachute &nbsp;·&nbsp; <kbd>Space</kbd> Hold to fire the rockets';
    if (s.chute === 'stowed' && !s.rocketsUsed) return '<kbd>P</kbd> Open the parachute';
    if (s.fuel <= 0) return s.v > 5 ? 'Out of fuel' : null;
    if (!s.rocketsUsed && s.alt < 3500) return '<kbd>Space</kbd> Hold to fire the landing rockets (this drops the parachute)';
    if (s.rocketsUsed) return '<kbd>Space</kbd> Hold to brake · touch down under 5 m/s';
    return null;
  }

  private land(s: DescentState): void {
    this.hud.prompt(null);
    this.hud.timescale(null);
    this.lander.setThrottle(0, this.t);
    this.game.sfx.rocket(0);
    this.game.sfx.alarm(false);
    this.burstDust(s.v);
    const fate = landingFate(s, this.profile.world.id);
    this.phaseT = 0;
    if (!getFate(fate).terminal) {
      this.phase = 'touchdown';
      this.game.ui.caption(this.profile.touchdownCaption(s.v), 'subtitle');
      this.game.fate(fate);
    } else {
      this.phase = 'crash';
      this.game.sfx.thud();
      this.crashFate = fate;
    }
  }

  private leaving = false;
  private crashFate = '';
  private crashed = false;
  private finishCrash(): void {
    if (this.crashed) return;
    this.crashed = true;
    this.game.fate(this.crashFate);
  }

  private burstDust(speed: number): void {
    const pos = this.dust.geometry.attributes.position as THREE.BufferAttribute;
    const y = this.env.height(0, 0) + 0.5;
    for (let i = 0; i < pos.count; i++) {
      const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * (6 + speed * 0.3);
      pos.setXYZ(i, Math.cos(a) * 2, y, Math.sin(a) * 2);
      this.dustVel.set([Math.cos(a) * sp, 0.5 + Math.random() * 2.5, Math.sin(a) * sp], i * 3);
    }
    pos.needsUpdate = true;
    this.dustLife = 4;
  }

  private updateDust(dt: number): void {
    const mat = this.dust.material as THREE.PointsMaterial;
    // Rockets near the ground kick up dust continuously.
    if (this.phase === 'falling' && this.game.input.isDown('Space') && this.state.fuel > 0 && this.state.alt < 40 && this.dustLife < 1.5) {
      this.burstDust(2);
      this.dustLife = 2.2;
    }
    if (this.dustLife <= 0) { mat.opacity = 0; return; }
    this.dustLife -= dt;
    mat.opacity = Math.min(0.7, this.dustLife / 3);
    const pos = this.dust.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i, pos.getX(i) + this.dustVel[i * 3] * dt, pos.getY(i) + this.dustVel[i * 3 + 1] * dt, pos.getZ(i) + this.dustVel[i * 3 + 2] * dt);
      // With air, dust billows and hangs. Without it, every grain flies on a clean arc and drops.
      const drag = this.env.hasAir ? 0.985 : 1;
      this.dustVel[i * 3] *= drag;
      this.dustVel[i * 3 + 2] *= drag;
      this.dustVel[i * 3 + 1] -= this.profile.world.gravity * dt * (this.env.hasAir ? 0.3 : 1);
    }
    pos.needsUpdate = true;
  }

  exit(): void {
    this.hud?.destroy();
    this.game.sfx.alarm(false);
  }
}
