import * as THREE from 'three';
import { MarsLights, MarsSky } from './marsSky';
import { createRocks, createTerrain, heightAt as marsHeight } from './marsTerrain';
import { createMoonRocks, createMoonTerrain, heightAt as moonHeight } from './moonTerrain';
import { makePlanet } from './planet';
import { createStars, glowSprite } from './stars';

/** Everything a stage needs from a world's surroundings: ground, sky, light. */
export interface Env {
  readonly height: (x: number, z: number) => number;
  readonly hasAir: boolean;
  readonly dustColor: string;
  readonly sun: THREE.DirectionalLight;
  readonly root: THREE.Group;
  /** Keep the sky centred on the camera and the shadows around `focus`. */
  update(camera: THREE.Camera, focus: THREE.Vector3): void;
}

export interface EnvOptions {
  near: [size: number, segments: number];
  far: [size: number, segments: number];
  rocks: number;
  shadow: number;
  clear?: { x: number; z: number; r: number }[];
  /** How far below the near ground the coarse far ground sits, so it never pokes through. */
  farDrop?: number;
}

export class MarsEnv implements Env {
  readonly height = marsHeight;
  readonly hasAir = true;
  readonly dustColor = '#b07048';
  readonly root = new THREE.Group();
  readonly sky = new MarsSky();
  readonly lights: MarsLights;
  get sun(): THREE.DirectionalLight { return this.lights.sun; }

  constructor(scene: THREE.Scene, o: EnvOptions, sunElevDeg = 32, sunAz = 0.9) {
    this.sky.setSun(THREE.MathUtils.degToRad(sunElevDeg), sunAz);
    this.lights = new MarsLights(this.sky, o.shadow);
    this.root.add(this.sky.mesh, this.sky.stars, this.lights.sun, this.lights.sun.target, this.lights.hemi);
    this.root.add(createTerrain(o.near[0], o.near[1]));
    const mid = createTerrain(o.far[0], o.far[1]);
    mid.position.y = -(o.farDrop ?? 0.6);
    mid.receiveShadow = false;
    this.root.add(mid);
    if (o.rocks) this.root.add(createRocks(o.rocks, Math.min(175, o.near[0] / 2 - 15), 77, o.clear));
    scene.add(this.root);
    scene.fog = new THREE.FogExp2(this.sky.horizonColor(), o.near[0] > 2000 ? 0.00004 : 0.0011);
  }

  update(camera: THREE.Camera, focus: THREE.Vector3): void {
    this.sky.mesh.position.copy(camera.position);
    this.sky.stars.position.copy(camera.position);
    this.sky.update();
    this.lights.update(focus);
  }
}

/**
 * The Moon near its south pole: black sky, a low Sun, Earth hanging near the horizon,
 * hard black shadows, and no haze at all (there is no air).
 */
export class MoonEnv implements Env {
  readonly height = moonHeight;
  readonly hasAir = false;
  readonly dustColor = '#9c9a94';
  readonly root = new THREE.Group();
  readonly sun = new THREE.DirectionalLight('#fffaf0', 3.4);
  readonly sunDir: THREE.Vector3;
  private skyGroup = new THREE.Group();

  constructor(scene: THREE.Scene, o: EnvOptions, sunElevDeg = 7, sunAz = 2.4) {
    scene.background = new THREE.Color('#000000');
    scene.fog = null;
    const el = THREE.MathUtils.degToRad(sunElevDeg);
    this.sunDir = new THREE.Vector3(Math.cos(el) * Math.sin(sunAz), Math.sin(el), -Math.cos(el) * Math.cos(sunAz));

    // Stars draw first and write no depth, so the ground always covers them.
    const stars = createStars(3500, 7000, 13);
    const sc = stars.geometry.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < sc.array.length; i++) sc.array[i] *= 0.55;
    stars.renderOrder = -2;
    const sunGlow = glowSprite('#fff4e0', 900, 1.6);
    sunGlow.position.copy(this.sunDir).multiplyScalar(7500);
    const earth = makePlanet({ radius: 110, color: '#2d6bd1', seed: 5, atmosphere: '#8ab8ff' });
    earth.position.set(-0.55, 0.1, -0.83).normalize().multiplyScalar(6500);
    earth.rotation.z = 0.4;
    this.skyGroup.add(stars, sunGlow, earth);
    this.root.add(this.skyGroup);

    if (o.shadow > 0) {
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(2048, 2048);
      const c = this.sun.shadow.camera;
      c.left = c.bottom = -o.shadow;
      c.right = c.top = o.shadow;
      c.near = 1;
      c.far = 600;
      this.sun.shadow.bias = -0.0006;
      this.sun.shadow.normalBias = 0.06;
    }
    this.root.add(this.sun, this.sun.target);
    // Faint fill: sunlight bouncing off the ground and Earthshine. Shadows stay nearly black.
    this.root.add(new THREE.HemisphereLight('#9aa6c0', '#3a3936', 0.22));

    // The ground casts shadows too: with the Sun this low, crater rims shade the floors behind them.
    const near = createMoonTerrain(o.near[0], o.near[1]);
    near.castShadow = o.shadow > 0;
    this.root.add(near);
    const far = createMoonTerrain(o.far[0], o.far[1]);
    far.position.y = -(o.farDrop ?? 0.5);
    far.receiveShadow = false;
    this.root.add(far);
    if (o.rocks) this.root.add(createMoonRocks(o.rocks, Math.min(175, o.near[0] / 2 - 15), 91, o.clear));
    scene.add(this.root);
  }

  update(camera: THREE.Camera, focus: THREE.Vector3): void {
    this.skyGroup.position.copy(camera.position);
    this.sun.position.copy(focus).addScaledVector(this.sunDir, 300);
    this.sun.target.position.copy(focus);
    this.sun.target.updateMatrixWorld();
  }
}
