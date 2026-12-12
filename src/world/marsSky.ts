import * as THREE from 'three';
import { createStars } from './stars';

/**
 * Mars sky: butterscotch by day, a blue halo around a low Sun (the real Martian blue sunset),
 * dark with stars at night, murky brown in a dust storm.
 */
export class MarsSky {
  readonly mesh: THREE.Mesh;
  readonly stars: THREE.Points;
  readonly sunDir = new THREE.Vector3(0.5, 0.4, -0.6).normalize();
  storm = 0;
  private mat: THREE.ShaderMaterial;

  constructor(radius = 9000) {
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uSunDir: { value: this.sunDir }, uStorm: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() { vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunDir; uniform float uStorm; varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float el = d.y;
          float sunEl = uSunDir.y;
          float cosA = dot(d, normalize(uSunDir));
          float day = smoothstep(-0.14, 0.18, sunEl);
          vec3 horizon = vec3(0.78, 0.5, 0.3);
          vec3 zenith = vec3(0.36, 0.22, 0.15);
          vec3 sky = mix(horizon, zenith, smoothstep(0.0, 0.7, max(el, 0.0))) * day;
          float low = 1.0 - smoothstep(0.02, 0.3, sunEl);
          float halo = pow(max(cosA, 0.0), mix(24.0, 9.0, low));
          vec3 haloCol = mix(vec3(0.9, 0.78, 0.62), vec3(0.18, 0.38, 0.95), low);
          sky += haloCol * halo * (0.35 + low * 0.55) * smoothstep(-0.1, 0.02, sunEl);
          float disc = smoothstep(0.99975, 0.9999, cosA) * step(-0.03, sunEl);
          sky += mix(vec3(2.2, 2.0, 1.8), vec3(1.3, 1.45, 1.8), low) * disc;
          sky += vec3(0.012, 0.01, 0.018);
          vec3 storm = vec3(0.3, 0.18, 0.1) * (0.12 + 0.88 * day);
          sky = mix(sky, storm, uStorm);
          gl_FragColor = vec4(sky, 1.0);
        }`,
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), this.mat);
    this.mesh.renderOrder = -2;
    this.mesh.frustumCulled = false;
    this.stars = createStars(2500, radius * 0.9, 9);
    this.stars.renderOrder = -1;
    (this.stars.material as THREE.PointsMaterial).transparent = true;
  }

  /** Sun elevation in radians (0 = horizon) and azimuth. */
  setSun(elevation: number, azimuth: number): void {
    this.sunDir.set(Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation), -Math.cos(elevation) * Math.cos(azimuth));
  }

  get daylight(): number {
    return THREE.MathUtils.smoothstep(this.sunDir.y, -0.14, 0.18);
  }

  update(): void {
    this.mat.uniforms.uStorm.value = this.storm;
    (this.stars.material as THREE.PointsMaterial).opacity = (1 - this.daylight) * (1 - this.storm);
    this.stars.visible = this.daylight < 0.98 && this.storm < 0.95;
  }

  /** Colour for fog and the horizon. */
  horizonColor(target = new THREE.Color()): THREE.Color {
    const day = this.daylight;
    target.setRGB(0.6 * day + 0.01, 0.38 * day + 0.008, 0.24 * day + 0.01);
    return target.lerp(new THREE.Color(0.3 * (0.12 + 0.88 * day), 0.18 * (0.12 + 0.88 * day), 0.1 * (0.12 + 0.88 * day)), this.storm);
  }
}

/** Sun + sky lights that follow the MarsSky state. */
export class MarsLights {
  readonly sun = new THREE.DirectionalLight('#ffe6c8', 2);
  readonly hemi = new THREE.HemisphereLight('#d9a46e', '#3a1d10', 0.6);

  constructor(private sky: MarsSky, shadowSize = 0) {
    if (shadowSize > 0) {
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(2048, 2048);
      const c = this.sun.shadow.camera;
      c.left = c.bottom = -shadowSize;
      c.right = c.top = shadowSize;
      c.near = 1;
      c.far = 400;
      this.sun.shadow.bias = -0.0005;
    }
  }

  update(focus: THREE.Vector3): void {
    const day = this.sky.daylight;
    const clear = 1 - this.sky.storm * 0.85;
    this.sun.intensity = 2.4 * day * clear;
    this.sun.position.copy(focus).addScaledVector(this.sky.sunDir, 150);
    this.sun.target.position.copy(focus);
    this.sun.target.updateMatrixWorld();
    this.hemi.intensity = 0.08 + 0.6 * day * (1 - this.sky.storm * 0.5);
  }
}
