import * as THREE from 'three';

export interface Astronaut {
  root: THREE.Group;
  helmet: THREE.Group;
  head: THREE.Mesh;
  /** Swing arms and legs; phase in radians, amount 0..1. */
  animate(phase: number, amount: number): void;
  setHelmetOn(on: boolean): void;
}

const suit = () => new THREE.MeshStandardMaterial({ color: '#ecebe6', roughness: 0.8, metalness: 0.02 });

/** A code-built astronaut, about 1.85 m tall, facing -Z. */
export function createAstronaut(): Astronaut {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const mat = suit();
  const dark = new THREE.MeshStandardMaterial({ color: '#5d6270', roughness: 0.7 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.45, 6, 16), mat);
  torso.position.y = 1.18;
  torso.scale.set(1.15, 1, 0.85);
  body.add(torso);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.26), mat);
  pack.position.set(0, 1.25, 0.3);
  body.add(pack);
  const packBand = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.28), dark);
  packBand.position.set(0, 1.42, 0.3);
  body.add(packBand);

  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.08), dark);
  panel.position.set(0, 1.2, -0.27);
  body.add(panel);
  const light = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 2, 0.8) }));
  light.position.set(0.07, 1.22, -0.32);
  body.add(light);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), new THREE.MeshStandardMaterial({ color: '#c99a7b', roughness: 0.7 }));
  head.position.y = 1.7;
  head.visible = false;
  body.add(head);

  const helmet = new THREE.Group();
  helmet.position.y = 1.7;
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 28, 20), mat);
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.205, 28, 20, Math.PI * 1.15, Math.PI * 0.7, Math.PI * 0.28, Math.PI * 0.42),
    new THREE.MeshStandardMaterial({ color: '#c9962b', metalness: 0.95, roughness: 0.12, envMapIntensity: 1.5 }),
  );
  visor.scale.setScalar(1.12);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 10, 28), dark);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.17;
  helmet.add(shell, visor, ring);
  body.add(helmet);

  const limb = (r: number, len: number, x: number, y: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 12), mat);
    m.position.y = -len / 2 - r;
    pivot.add(m);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.08, r * 1.08, 0.08, 12), dark);
    cuff.position.y = -len - r * 0.6;
    pivot.add(cuff);
    body.add(pivot);
    return pivot;
  };
  const armL = limb(0.085, 0.5, -0.38, 1.46);
  const armR = limb(0.085, 0.5, 0.38, 1.46);
  const legL = limb(0.11, 0.6, -0.14, 0.9);
  const legR = limb(0.11, 0.6, 0.14, 0.9);

  body.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  return {
    root, helmet, head,
    animate(phase, amount) {
      const s = Math.sin(phase) * amount;
      legL.rotation.x = s * 0.55;
      legR.rotation.x = -s * 0.55;
      armL.rotation.x = -s * 0.45;
      armR.rotation.x = s * 0.45;
      body.position.y = Math.abs(Math.cos(phase)) * 0.04 * amount;
    },
    setHelmetOn(on) {
      helmet.visible = on;
      head.visible = !on;
    },
  };
}
