import * as THREE from 'three';
import type { Game } from '../core/Game';
import type { Stage } from '../core/Stage';
import { createAstronaut } from '../actors/astronaut';
import { createCapsule } from '../actors/lander';
import { MARS_ENTRY, entryOutcome, newEntryState, stepEntry, type EntryParams, type EntryState } from '../physics/entry';
import { entryFate } from '../rules/fateRules';
import { EntryHud } from '../ui/hud';
import { makePlanet } from '../world/planet';
import { createStars, dotTexture } from '../world/stars';

const PLANET_R = 60;
const INTRO = 3.2;
const ENTRY_SPEED = 19500;  // km/h at the top of the atmosphere
const CHUTE_SPEED = 1500;   // km/h when the parachute can open
const TIME_SCALE = 11;      // ~4 real minutes of entry in 22 s of play
const CAM = new THREE.Vector3(4.2, 2.2, 7.6);
const LOOK = new THREE.Vector3(-0.6, -0.9, -3.5);

type Phase = 'intro' | 'flying' | 'burnup' | 'skip' | 'survived';

/** Steer the capsule through the entry corridor. */
export class EntryStage implements Stage {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(55, 1, 0.05, 3000);
  bloom = 0.7;
  private params: EntryParams;
  private state: EntryState;
  private planet: THREE.Group;
  private planetSpin = new THREE.Group();
  private glowLight = new THREE.PointLight('#ff8a3c', 0, 12, 1.5);
  private craft = new THREE.Group();
  private plasma: THREE.Mesh;
  private plasmaMat: THREE.ShaderMaterial;
  private wake: THREE.Mesh;
  private sparks: THREE.Points;
  private sparkVel: Float32Array;
  private hud!: EntryHud;
  private phase: Phase = 'intro';
  private t = 0;
  private phaseT = 0;
  private prevHeat = 0;
  private heatRate = 0;
  private driftPhase = [Math.random() * 6, Math.random() * 6];
  private driftBias = (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.2);
  private suitOnly: boolean;

  constructor(private game: Game) {
    this.suitOnly = game.run?.method === 'suit';
    this.params = { ...MARS_ENTRY, heatShield: !this.suitOnly };
    this.state = newEntryState(this.params);

    this.scene.background = new THREE.Color('#010205');
    this.scene.add(createStars(3000, 1500, 5));
    const sun = new THREE.DirectionalLight('#fff3e0', 1.5);
    sun.position.set(-50, 25, 10);
    this.scene.add(sun, new THREE.AmbientLight('#7a6a80', 0.35));

    this.planet = makePlanet({ radius: PLANET_R, color: '#b5532a', seed: 11, mars: true, detail: 1024, atmosphere: '#ff9a62', atmosphereScale: 1.035 });
    // Tip the pole sideways so the equator (not the white polar cap) passes under the capsule.
    this.planet.rotation.set(0, 0, Math.PI / 2 + 0.35);
    this.planetSpin.position.set(0, -PLANET_R - 3.2, -18);
    this.planetSpin.add(this.planet);
    this.scene.add(this.planetSpin);

    if (this.suitOnly) {
      const a = createAstronaut();
      a.root.position.y = -0.9;
      a.root.rotation.x = Math.PI / 2;
      a.animate(0.6, 0.6);
      const holder = new THREE.Group();
      holder.add(a.root);
      holder.rotation.x = -Math.PI / 2;
      this.craft.add(holder);
    } else {
      this.craft.add(createCapsule().root);
    }
    this.scene.add(this.craft);

    // Plasma shell in front of the heat shield, and a glowing wake behind.
    this.plasmaMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uHeat: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec3 vN; varying vec3 vV; varying vec3 vP;
        void main() { vec4 wp = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-wp.xyz); vP = position; gl_Position = projectionMatrix * wp; }`,
      fragmentShader: /* glsl */ `
        uniform float uTime; uniform float uHeat; varying vec3 vN; varying vec3 vV; varying vec3 vP;
        void main() {
          float rim = pow(1.0 - abs(dot(vN, vV)), 1.6);
          float flick = 0.75 + 0.25 * sin(vP.x * 9.0 + uTime * 23.0) * sin(vP.z * 7.0 - uTime * 17.0);
          vec3 col = mix(vec3(1.3, 0.42, 0.1), vec3(1.7, 1.1, 1.25), clamp(uHeat - 0.8, 0.0, 1.0));
          float a = (0.15 + rim * 0.8) * flick * min(uHeat, 1.4) * 0.6;
          gl_FragColor = vec4(col * a, a);
        }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    this.plasma = new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 16, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), this.plasmaMat);
    this.plasma.position.y = 0.55;
    this.craft.add(this.plasma);
    this.glowLight.position.y = -1.6;
    this.craft.add(this.glowLight);
    this.wake = new THREE.Mesh(
      new THREE.ConeGeometry(0.95, 4.5, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 0.5, 0.2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.wake.position.y = 2.6;
    this.wake.visible = false;
    this.craft.add(this.wake);

    const n = 220;
    const pos = new Float32Array(n * 3);
    this.sparkVel = new Float32Array(n);
    for (let i = 0; i < n; i++) this.resetSpark(pos, i, true);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.sparks = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(2.2, 1.0, 0.4), size: 0.09, map: dotTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.craft.add(this.sparks);
  }

  private resetSpark(pos: Float32Array, i: number, scatter = false): void {
    const a = Math.random() * Math.PI * 2, r = 0.8 + Math.random() * 0.6;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = -0.4 + (scatter ? Math.random() * 4.5 : 0);
    pos[i * 3 + 2] = Math.sin(a) * r;
    this.sparkVel[i] = 6 + Math.random() * 10;
  }

  enter(): void {
    this.hud = new EntryHud(document.getElementById('ui')!, this.params, this.suitOnly);
    this.hud.el.style.opacity = '0';
    this.game.ui.caption(`Mars<b>Entry interface</b>125 km up · over 19,000 km/h`, 'intro');
    this.game.ui.help(this.suitOnly ? 'No heat shield. Good luck.' : '<kbd>W</kbd>/<kbd>↑</kbd> shallower · <kbd>S</kbd>/<kbd>↓</kbd> steeper · Keep the marker in the green band');
    this.game.sfx.wind(0.15, 2400);
    this.game.sfx.whoosh();
  }

  update(dt: number): void {
    this.t += dt;
    this.phaseT += dt;
    const input = this.game.input;
    const sfx = this.game.sfx;

    if (this.phase === 'intro') {
      const k = Math.min(1, this.phaseT / INTRO);
      const e = k * k * (3 - 2 * k);
      this.camera.position.set(THREE.MathUtils.lerp(10, CAM.x, e), THREE.MathUtils.lerp(9, CAM.y, e), THREE.MathUtils.lerp(34, CAM.z, e));
      this.camera.lookAt(LOOK);
      if (k >= 1) {
        this.phase = 'flying';
        this.phaseT = 0;
        this.game.ui.caption(null);
        this.hud.el.style.transition = 'opacity .5s';
        this.hud.el.style.opacity = '1';
      }
    } else if (this.phase === 'flying') {
      const pitch = (input.isDown('KeyW', 'ArrowUp') ? 1 : 0) - (input.isDown('KeyS', 'ArrowDown') ? 1 : 0);
      const [a, b] = this.driftPhase;
      const drift = 2.0 * Math.sin(this.state.t * 0.9 + a) + 1.2 * Math.sin(this.state.t * 2.3 + b) + this.driftBias;
      this.prevHeat = this.state.heat;
      this.state = stepEntry(this.state, pitch as -1 | 0 | 1, drift, dt, this.params);
      this.heatRate = (this.state.heat - this.prevHeat) / Math.max(dt, 1e-4);
      const outcome = entryOutcome(this.state, this.params);
      if (outcome !== 'ongoing') {
        this.phase = outcome as Phase;
        this.phaseT = 0;
        sfx.alarm(false);
        if (outcome === 'survived') this.game.ui.caption(this.suitOnly ? '' : 'The heat shield held. Parachute next.');
        if (outcome === 'skip') this.game.ui.caption('You bounced off the top of the atmosphere…');
      }
      const progress = Math.min(1, this.state.t / this.params.duration);
      this.hud.update(this.state, ENTRY_SPEED - (ENTRY_SPEED - CHUTE_SPEED) * Math.pow(progress, 0.8));
      this.hud.timescale(TIME_SCALE);
      const [steep, shallow] = this.params.corridor;
      sfx.alarm(this.state.angle < steep - 0.5 || this.state.angle > shallow + 0.5 || this.state.heat > 0.8);
    }

    // Visuals shared by all phases.
    const centreRate = 0.6 / this.params.duration;
    const glow = this.phase === 'burnup' ? 2 : this.phase === 'skip' ? Math.max(0, 1 - this.phaseT) * 0.4 : Math.min(2, (this.heatRate / centreRate) * 0.55);
    const shown = this.phase === 'intro' ? 0 : glow;
    this.plasmaMat.uniforms.uTime.value = this.t;
    this.plasmaMat.uniforms.uHeat.value = THREE.MathUtils.lerp(this.plasmaMat.uniforms.uHeat.value, shown, 0.1);
    const heat = this.plasmaMat.uniforms.uHeat.value as number;
    this.plasma.scale.setScalar(1 + heat * 0.15);
    (this.wake.material as THREE.MeshBasicMaterial).opacity = Math.min(0.3, heat * 0.18);
    (this.sparks.material as THREE.PointsMaterial).opacity = Math.min(0.9, heat * 0.7);
    const pos = this.sparks.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      pos.array[i * 3 + 1] += this.sparkVel[i] * dt;
      if (pos.array[i * 3 + 1] > 4.5) this.resetSpark(pos.array as Float32Array, i);
    }
    pos.needsUpdate = true;
    sfx.rumble(Math.min(1, heat * 0.6));
    this.game.fx.set({ heat: Math.min(0.8, heat * 0.35) });

    // Point the heat shield along the flight path (exaggerated so it reads on screen).
    const gammaRad = THREE.MathUtils.degToRad(this.state.angle * 1.6);
    this.craft.rotation.x = Math.PI / 2 + gammaRad;
    this.planetSpin.rotation.x += dt * (this.phase === 'skip' ? 0.004 : 0.018);
    this.glowLight.intensity = heat * 25;

    if (this.phase === 'flying') {
      const shake = this.game.reducedMotion ? 0 : Math.min(0.12, this.state.g * 0.006);
      this.camera.position.set(CAM.x + (Math.random() - 0.5) * shake, CAM.y + (Math.random() - 0.5) * shake, CAM.z);
      this.camera.lookAt(LOOK);
    }

    if (this.phase === 'burnup') {
      this.game.fx.set({ white: Math.min(1, this.phaseT / 1.6), heat: 0.8 });
      sfx.rumble(1);
      if (this.phaseT > 1.8) this.finish();
    } else if (this.phase === 'skip') {
      this.craft.position.y += dt * (1 + this.phaseT * 3);
      this.craft.position.z -= dt * 4;
      this.camera.position.z += dt * 6;
      this.camera.position.y += dt * 1.5;
      this.camera.lookAt(this.craft.position);
      this.planetSpin.position.y -= dt * 4;
      if (this.phaseT > 3.2) this.finish();
    } else if (this.phase === 'survived') {
      if (this.phaseT > 1.4) this.finish();
    }
  }

  private finished = false;
  private finish(): void {
    if (this.finished || !this.game.run) return;
    this.finished = true;
    const fate = entryFate(this.phase === 'burnup' ? 'burnup' : this.phase === 'skip' ? 'skip' : 'survived', this.game.run.method);
    if (fate) this.game.fate(fate);
    else void this.game.goto('descent');
  }

  exit(): void {
    this.hud?.destroy();
    this.game.sfx.alarm(false);
  }
}

