import * as THREE from 'three';
import type { Game } from '../core/Game';
import type { Stage } from '../core/Stage';
import { WORLDS } from '../data/worlds';
import { getFate } from '../data/fates';
import { createAstronaut } from '../actors/astronaut';
import { createSurfaceLander } from '../actors/lander';
import { Walker } from '../actors/walker';
import { MoonHud } from '../ui/hud';
import { MoonEnv } from '../world/env';
import { SHADOW_CRATER, inShadowCrater } from '../world/moonTerrain';
import { dotTexture } from '../world/stars';
import { HelmetOff } from './helmetOff';

const G = WORLDS.moon.gravity;
const DUST_AFTER_M = 40;        // metres walked before the dust discovery
const HEATER_SECONDS = 22;      // seconds of play in the dark crater before the heaters lose (time ×300 ≈ 2 hours)
const CRATER_TIME_SCALE = 300;

type Ending = null | { kind: 'helmet'; seq: HelmetOff } | { kind: 'cold'; t: number; step: number };

/** The Moon near its south pole: low Sun, black sky, Earth on the horizon, and a crater that never sees light. */
export class MoonSurfaceStage implements Stage {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, 1, 0.1, 20000);
  bloom = 0.4;
  private env: MoonEnv;
  private walker: Walker;
  private hud!: MoonHud;
  private lander = createSurfaceLander();
  private lamp: THREE.SpotLight;
  private ending: Ending = null;
  private missionT = 0;
  private cold = 0;          // seconds spent in the crater (recovers slowly outside)
  private jumped = false;
  private wasInShadow = false;
  private dust: THREE.Points;
  private dustVel: Float32Array;
  private dustNext = 0;

  constructor(private game: Game) {
    this.env = new MoonEnv(this.scene, {
      near: [400, 260], far: [5000, 200], rocks: 1000, shadow: 70, farDrop: 0.5,
      clear: [{ x: 0, z: 0, r: 7 }, { x: 2.5, z: 8, r: 3 }],
    });
    this.lander.root.position.y = this.env.height(0, 0);
    this.lander.dosimeter.visible = false;
    this.lander.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.scene.add(this.lander.root);

    const astro = createAstronaut();
    this.scene.add(astro.root);
    this.walker = new Walker(astro, {
      gravity: G, height: this.env.height, walkSpeed: 1.5, jumpSpeed: 2.6, bounds: 160,
      solid: [{ x: 0, z: 0, r: 2.3 }],
    });
    this.walker.place(2.5, 8);
    // Face the dark crater so players notice it.
    this.walker.camYaw = Math.atan2(-(SHADOW_CRATER.x - 2.5), -(SHADOW_CRATER.z - 8));

    this.lamp = new THREE.SpotLight('#fff4e0', 0, 35, 0.55, 0.5, 1.2);
    this.lamp.position.set(0, 1.75, -0.2);
    this.lamp.target.position.set(0, 0.3, -7);
    astro.root.add(this.lamp, this.lamp.target);

    // Footstep dust: with no air, each grain flies on a clean arc and drops straight back.
    const n = 240;
    this.dustVel = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-999), 3));
    this.dust = new THREE.Points(g, new THREE.PointsMaterial({ color: '#b9b7b0', size: 0.06, map: dotTexture(), transparent: true, depthWrite: false }));
    this.dust.frustumCulled = false;
    this.scene.add(this.dust);
  }

  enter(): void {
    this.hud = new MoonHud(document.getElementById('ui')!);
    this.game.ui.help('<kbd>W A S D</kbd> walk · <kbd>Space</kbd> jump · drag to look · <kbd>H</kbd> take off helmet');
    this.game.ui.caption('No air means no sound. All you can hear is your own breathing.', 'subtitle');
    setTimeout(() => { if (!this.ending) this.game.ui.caption(null); }, 4500);
    this.game.sfx.breath(true);
  }

  // Exposed for playtests.
  get pos(): THREE.Vector3 { return this.walker.pos; }
  get distanceWalked(): number { return this.walker.distanceWalked; }
  set camYaw(v: number) { this.walker.camYaw = v; }

  update(dt: number): void {
    const input = this.game.input;
    const w = this.walker;
    const shadow = inShadowCrater(w.pos.x, w.pos.z);
    const scale = shadow && !this.ending ? CRATER_TIME_SCALE : 1;
    this.missionT += dt * scale;
    this.hud.timescale(scale > 1 ? scale : null);

    if (!this.ending) {
      const r = w.move(input, dt);
      if (r.moving && !r.airborne) this.kickDust(dt, 2, 0.6);
      if (r.landed) {
        this.kickDust(1, 14, 1.2);
        if (!this.jumped) { this.jumped = true; this.game.fate('moon-jump'); }
      }
      if (w.distanceWalked > DUST_AFTER_M) this.game.fate('moon-dust');
      this.interact();
      if (input.wasPressed('KeyH')) this.startHelmetOff();
    }

    // The dark crater: heaters run flat out, and lose.
    if (shadow && !this.wasInShadow && !this.ending) this.game.ui.caption('Permanent shadow. The Sun never reaches this crater floor. Time speeds up while you are in here.', 'subtitle');
    if (!shadow && this.wasInShadow && !this.ending) this.game.ui.caption(null);
    this.wasInShadow = shadow;
    if (!this.ending) {
      this.cold = shadow ? this.cold + dt : Math.max(0, this.cold - dt * 0.5);
      this.game.sfx.alarm(this.cold > HEATER_SECONDS * 0.6);
      this.game.fx.set({ frost: THREE.MathUtils.clamp((this.cold / HEATER_SECONDS - 0.55) * 1.2, 0, 0.5) });
      if (this.cold >= HEATER_SECONDS) this.ending = { kind: 'cold', t: 0, step: -1 };
    }
    this.lamp.intensity = shadow || Math.hypot(w.pos.x - SHADOW_CRATER.x, w.pos.z - SHADOW_CRATER.z) < SHADOW_CRATER.r * 1.1 ? 45 : 0;

    if (this.ending?.kind === 'helmet') {
      if (this.ending.seq.update(dt, this.camera)) this.end('moon-helmet-off');
    } else if (this.ending?.kind === 'cold') {
      this.runCold(dt);
      w.followCamera(this.camera, input);
    } else {
      w.followCamera(this.camera, input);
    }

    this.env.update(this.camera, w.pos);
    this.updateDust(dt);
    const heater = Math.max(0, 1 - this.cold / HEATER_SECONDS);
    const m = Math.floor(this.missionT / 60);
    this.hud.update({
      clock: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:${String(Math.floor(this.missionT % 60)).padStart(2, '0')}`,
      shadow,
      pressure: this.ending?.kind === 'helmet' ? 'NONE' : 'Sealed',
      o2: this.ending?.kind === 'helmet' ? Math.max(0, 96 - this.ending.seq.t * 30) : 96,
      heater,
    });
  }

  private interact(): void {
    const near = Math.hypot(this.walker.pos.x, this.walker.pos.z) < 4.5;
    this.hud.prompt(near ? '<kbd>R</kbd> Climb back in and return to orbit' : null);
    if (near && this.game.input.wasPressed('KeyR')) this.game.completeRun();
  }

  private startHelmetOff(): void {
    if (this.ending) return;
    this.hud.prompt(null);
    this.game.ui.help(null);
    this.game.fx.set({ frost: 0 });
    this.ending = { kind: 'helmet', seq: new HelmetOff(this.game, this.walker, this.scene, 'moon-helmet-off', this.env.height) };
  }

  private runCold(dt: number): void {
    const e = this.ending as { kind: 'cold'; t: number; step: number };
    e.t += dt;
    const lines = getFate('moon-shadow-crater').timeline;
    const step = [0, 2.5, 5].filter((x) => e.t >= x).length - 1;
    if (step !== e.step) {
      e.step = step;
      this.hud.prompt(null);
      this.game.ui.help(null);
      if (lines[step]) this.game.ui.caption(lines[step].text, 'subtitle');
      if (step === 0) this.game.sfx.heartbeat(true, 70);
    }
    this.game.fx.set({ frost: Math.min(1, 0.5 + e.t / 6), desat: Math.min(0.7, e.t / 7), black: Math.max(0, (e.t - 7) / 2) });
    this.walker.astro.root.rotation.x = -THREE.MathUtils.smoothstep(e.t, 4, 8) * 1.2;
    if (e.t > 9.2) this.end('moon-shadow-crater');
  }

  private ended = false;
  private end(fate: string): void {
    if (this.ended) return;
    this.ended = true;
    this.game.fate(fate);
  }

  private kickDust(dt: number, count: number, speed: number): void {
    this.dustNext -= dt;
    if (count < 10 && this.dustNext > 0) return;
    this.dustNext = 0.18;
    const pos = this.dust.geometry.attributes.position as THREE.BufferAttribute;
    const w = this.walker;
    for (let k = 0; k < count; k++) {
      const i = Math.floor(Math.random() * pos.count);
      const a = Math.random() * Math.PI * 2;
      pos.setXYZ(i, w.pos.x + Math.cos(a) * 0.15, w.pos.y + 0.05, w.pos.z + Math.sin(a) * 0.15);
      this.dustVel.set([Math.cos(a) * speed * Math.random(), 0.6 + Math.random() * speed, Math.sin(a) * speed * Math.random()], i * 3);
    }
    pos.needsUpdate = true;
  }

  private updateDust(dt: number): void {
    const pos = this.dust.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < -900) continue;
      const nx = pos.getX(i) + this.dustVel[i * 3] * dt, nz = pos.getZ(i) + this.dustVel[i * 3 + 2] * dt;
      this.dustVel[i * 3 + 1] -= G * dt;
      const ny = y + this.dustVel[i * 3 + 1] * dt;
      pos.setXYZ(i, nx, ny < this.env.height(nx, nz) ? -999 : ny, nz);
    }
    pos.needsUpdate = true;
  }

  exit(): void {
    this.hud?.destroy();
    this.game.sfx.alarm(false);
    this.game.sfx.heartbeat(false);
    this.game.sfx.breath(false);
  }
}
