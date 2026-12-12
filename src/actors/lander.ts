import * as THREE from 'three';

const hull = () => new THREE.MeshStandardMaterial({ color: '#d9dbe0', roughness: 0.55, metalness: 0.35 });
const shieldMat = () => new THREE.MeshStandardMaterial({ color: '#4b2f22', roughness: 0.95 });

/** Entry capsule, built along +Y with the heat shield at -Y. About 2 units across. */
export function createCapsule(): { root: THREE.Group; shield: THREE.Mesh } {
  const root = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 1.0, 1.15, 40), hull());
  body.position.y = 0.05;
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.2, 32), hull());
  nose.position.y = 0.72;
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.25, 40, 12, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), shieldMat());
  shield.position.y = 0.6;
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.05), new THREE.MeshStandardMaterial({ color: '#10141c', metalness: 0.9, roughness: 0.1 }));
  win.position.set(0, 0.25, 0.68);
  win.rotation.x = -0.33;
  root.add(body, nose, shield, win);
  return { root, shield };
}

export interface DescentLander {
  root: THREE.Group;
  capsule: THREE.Group;
  shield: THREE.Mesh;
  chute: THREE.Group;
  plume: THREE.Mesh;
  legs: THREE.Group;
  setThrottle(t: number, time: number): void;
}

/** Capsule + parachute + landing rockets for the descent stage. Units are metres. */
export function createDescentLander(): DescentLander {
  const root = new THREE.Group();
  const { root: capsule, shield } = createCapsule();
  capsule.scale.setScalar(1.6);
  root.add(capsule);

  // Parachute: a striped dome with lines down to the capsule.
  const chute = new THREE.Group();
  const canopyGeo = new THREE.SphereGeometry(10, 32, 10, 0, Math.PI * 2, 0, Math.PI * 0.36);
  const colors: number[] = [];
  const pos = canopyGeo.attributes.position;
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const a = Math.atan2(pos.getZ(i), pos.getX(i));
    const stripe = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 16) % 2;
    c.set(stripe ? '#f2f0ea' : '#e8692c');
    colors.push(c.r, c.g, c.b);
  }
  canopyGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const canopy = new THREE.Mesh(canopyGeo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }));
  canopy.position.y = 12;
  const rimY = 12 + 10 * Math.cos(Math.PI * 0.36), rimR = 10 * Math.sin(Math.PI * 0.36);
  const lines: number[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    lines.push(Math.cos(a) * rimR, rimY, Math.sin(a) * rimR, 0, 1.4, 0);
  }
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  chute.add(canopy, new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: '#cfc7b8' })));
  chute.visible = false;
  root.add(chute);

  // Landing legs, folded out near the ground.
  const legs = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 8), hull());
    leg.position.set(Math.cos(a) * 1.4, -1.3, Math.sin(a) * 1.4);
    leg.rotation.z = Math.cos(a) * 0.45;
    leg.rotation.x = -Math.sin(a) * 0.45;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.08, 12), hull());
    foot.position.set(Math.cos(a) * 1.75, -2.05, Math.sin(a) * 1.75);
    legs.add(leg, foot);
  }
  legs.visible = false;
  root.add(legs);

  // Rocket plume: additive cone pointing down.
  const plume = new THREE.Mesh(
    new THREE.ConeGeometry(0.9, 6, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.6, 0.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  );
  plume.rotation.x = Math.PI;
  plume.position.y = -4.5;
  root.add(plume);

  root.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  plume.castShadow = false;

  return {
    root, capsule, shield, chute, plume, legs,
    setThrottle(t, time) {
      const flick = 0.85 + Math.sin(time * 60) * 0.08 + Math.random() * 0.07;
      (plume.material as THREE.MeshBasicMaterial).opacity = t * 0.85 * flick;
      plume.scale.set(1, Math.max(0.01, t * flick), 1);
      plume.visible = t > 0.01;
    },
  };
}

export interface SurfaceLander {
  root: THREE.Group;
  dosimeter: THREE.Object3D;
  panels: THREE.Mesh[];
}

/** The landed capsule on its legs, with solar panels and a dosimeter box. About 5 m tall. */
export function createSurfaceLander(): SurfaceLander {
  const root = new THREE.Group();
  const d = createDescentLander();
  d.chute.visible = false;
  d.legs.visible = true;
  d.shield.visible = false;
  d.plume.visible = false;
  d.root.position.y = 2.1;
  root.add(d.root);

  const panelMat = new THREE.MeshStandardMaterial({ color: '#1b2a55', metalness: 0.6, roughness: 0.25, emissive: '#0a1022' });
  const frame = new THREE.MeshStandardMaterial({ color: '#b9bcc4', metalness: 0.5, roughness: 0.5 });
  const panels: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.08), frame);
    arm.position.set(side * 2.0, 2.6, 0);
    const p = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.05, 1.6), panelMat);
    p.position.set(side * 4.0, 2.65, 0);
    p.rotation.z = side * 0.18;
    p.castShadow = true;
    panels.push(p);
    root.add(arm, p);
  }

  const dosimeter = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 0.2), frame);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 2.5, 0.9) }));
  lamp.position.set(0.1, 0.06, 0.11);
  dosimeter.add(box, lamp);
  dosimeter.position.set(0, 1.4, 1.55);
  root.add(dosimeter);

  const ladder = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), frame);
    rung.rotation.z = Math.PI / 2;
    rung.position.y = 0.3 + i * 0.3;
    ladder.add(rung);
  }
  ladder.position.set(0, 0, -1.6);
  root.add(ladder);

  return { root, dosimeter, panels };
}
