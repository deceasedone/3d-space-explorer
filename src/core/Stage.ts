import type * as THREE from 'three';

export type StageId = 'ship' | 'orbit' | 'entry' | 'descent' | 'surface';

export interface Stage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Kept and reused between visits (its scene is never disposed). */
  persistent?: boolean;
  /** Bloom strength for this stage. */
  bloom?: number;
  enter(): void;
  update(dt: number): void;
  exit(): void;
}
