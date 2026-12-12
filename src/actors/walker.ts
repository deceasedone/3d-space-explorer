import * as THREE from 'three';
import type { Input } from '../core/input';
import type { Astronaut } from './astronaut';

export interface WalkerOptions {
  gravity: number;
  height: (x: number, z: number) => number;
  walkSpeed: number;
  jumpSpeed: number;
  bounds: number;
  /** Spots the astronaut cannot walk into (e.g. the lander). */
  solid?: { x: number; z: number; r: number }[];
}

export interface StepResult {
  moving: boolean;
  airborne: boolean;
  /** True on the frame the astronaut lands from a jump. */
  landed: boolean;
}

/** Third-person walking with a follow camera, shared by every surface. */
export class Walker {
  readonly pos = new THREE.Vector3();
  vy = 0;
  facing = Math.PI;
  camYaw = 0.25;
  camPitch = 0.32;
  camDist = 7.5;
  distanceWalked = 0;
  private walkPhase = 0;
  private wasAirborne = false;
  private tmp = new THREE.Vector3();

  constructor(readonly astro: Astronaut, private o: WalkerOptions) {}

  place(x: number, z: number): void {
    this.pos.set(x, this.o.height(x, z), z);
  }

  move(input: Input, dt: number): StepResult {
    const fwd = (input.isDown('KeyW', 'ArrowUp') ? 1 : 0) - (input.isDown('KeyS', 'ArrowDown') ? 1 : 0);
    const side = (input.isDown('KeyD', 'ArrowRight') ? 1 : 0) - (input.isDown('KeyA', 'ArrowLeft') ? 1 : 0);
    const moving = fwd !== 0 || side !== 0;
    if (moving) {
      const fx = -Math.sin(this.camYaw), fz = -Math.cos(this.camYaw);
      let mx = fx * fwd - fz * side, mz = fz * fwd + fx * side;
      const len = Math.hypot(mx, mz);
      mx /= len; mz /= len;
      const step = this.o.walkSpeed * dt;
      this.pos.x += mx * step;
      this.pos.z += mz * step;
      this.distanceWalked += step;
      let d = Math.atan2(-mx, -mz) - this.facing;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.facing += d * Math.min(1, dt * 8);
    }
    for (const s of this.o.solid ?? []) {
      const dx = this.pos.x - s.x, dz = this.pos.z - s.z, r = Math.hypot(dx, dz);
      if (r < s.r && r > 0) { this.pos.x = s.x + (dx / r) * s.r; this.pos.z = s.z + (dz / r) * s.r; }
    }
    const r = Math.hypot(this.pos.x, this.pos.z);
    if (r > this.o.bounds) { this.pos.x *= this.o.bounds / r; this.pos.z *= this.o.bounds / r; }

    const ground = this.o.height(this.pos.x, this.pos.z);
    if (input.wasPressed('Space') && this.pos.y <= ground + 0.01) this.vy = this.o.jumpSpeed;
    this.vy -= this.o.gravity * dt;
    this.pos.y += this.vy * dt;
    if (this.pos.y <= ground) { this.pos.y = ground; this.vy = 0; }
    const airborne = this.pos.y > ground + 0.02;
    const landed = this.wasAirborne && !airborne;
    this.wasAirborne = airborne;

    this.walkPhase += dt * (moving ? 6 * (this.o.walkSpeed / 1.7) : 0);
    this.astro.animate(this.walkPhase, moving && !airborne ? 1 : airborne ? 0.4 : 0);
    this.astro.root.position.copy(this.pos);
    this.astro.root.rotation.y = this.facing;
    return { moving, airborne, landed };
  }

  /** Orbit camera behind the astronaut (drag to turn, scroll to zoom). */
  followCamera(camera: THREE.PerspectiveCamera, input: Input): void {
    const drag = input.takeDrag();
    this.camYaw -= drag.x * 0.005;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + drag.y * 0.004, -0.15, 1.2);
    this.camDist = THREE.MathUtils.clamp(this.camDist * (1 + input.takeWheel() * 0.1), 3, 16);
    const target = this.tmp.set(this.pos.x, this.pos.y + 1.5, this.pos.z);
    const cp = Math.cos(this.camPitch);
    camera.position.set(
      target.x + Math.sin(this.camYaw) * cp * this.camDist,
      target.y + Math.sin(this.camPitch) * this.camDist,
      target.z + Math.cos(this.camYaw) * cp * this.camDist,
    );
    const minY = this.o.height(camera.position.x, camera.position.z) + 0.4;
    if (camera.position.y < minY) camera.position.y = minY;
    camera.lookAt(target);
  }
}
