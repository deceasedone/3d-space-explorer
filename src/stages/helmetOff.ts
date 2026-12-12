import * as THREE from 'three';
import type { Game } from '../core/Game';
import { getFate } from '../data/fates';
import type { Walker } from '../actors/walker';

/**
 * Taking the helmet off in (near-)vacuum: about 12 seconds told through the visor and the HUD,
 * never through injury. Captions come from the fate's own timeline.
 */
export class HelmetOff {
  t = 0;
  private step = -1;
  private dropped: THREE.Object3D;
  private readonly at = [0, 3, 6.5, 9.5];

  constructor(private game: Game, private walker: Walker, scene: THREE.Scene, private fateId: string, private height: (x: number, z: number) => number) {
    const astro = walker.astro;
    astro.setHelmetOn(false);
    this.dropped = astro.helmet.clone();
    astro.helmet.getWorldPosition(this.dropped.position);
    this.dropped.visible = true;
    scene.add(this.dropped);
    game.sfx.alarm(true);
    game.sfx.whoosh();
  }

  /** Returns true once it is over and the fate should be shown. */
  update(dt: number, camera: THREE.PerspectiveCamera): boolean {
    this.t += dt;
    const { fx, sfx, ui } = this.game;
    const lines = getFate(this.fateId).timeline;
    const step = this.at.filter((x) => this.t >= x).length - 1;
    if (step !== this.step) {
      this.step = step;
      if (lines[step]) ui.caption(lines[step].text, 'subtitle');
      if (step === 0) sfx.breath(true);
      if (step === 1) sfx.heartbeat(true, 120);
      if (step === 2) { sfx.alarm(false); sfx.breath(false); }
    }
    const k = this.t / 12;
    fx.set({ tunnel: Math.min(1, k * 1.15), blur: Math.min(4, k * 5), desat: Math.min(0.85, k), red: this.t < 6 ? 0.3 + 0.3 * Math.sin(this.t * 8) : 0, black: Math.max(0, (this.t - 9) / 3) });
    sfx.muffle(Math.min(0.95, k * 1.1));

    // A gentle collapse: kneel, then lie down.
    const w = this.walker;
    const c = THREE.MathUtils.smoothstep(this.t, 6, 10.5);
    w.astro.root.rotation.x = -c * 1.35;
    w.astro.root.position.y = w.pos.y + 0.25 * c;
    w.astro.animate(0, 0);
    const hp = this.dropped.position;
    const ground = this.height(hp.x, hp.z) + 0.24;
    if (hp.y > ground) hp.y = Math.max(ground, hp.y - dt * 2.5);
    hp.x += dt * 0.3;

    // Close-up from the front.
    const front = new THREE.Vector3(w.pos.x - Math.sin(w.facing) * 2.4, w.pos.y + 1.7, w.pos.z - Math.cos(w.facing) * 2.4);
    camera.position.lerp(front, Math.min(1, this.t / 2) * 0.08 + 0.02);
    camera.lookAt(w.pos.x, w.pos.y + 1.3 - Math.min(1, this.t / 10) * 0.8, w.pos.z);
    return this.t > 12.2;
  }
}
