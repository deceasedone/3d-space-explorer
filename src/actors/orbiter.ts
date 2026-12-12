import * as THREE from 'three';
import { createCapsule } from './lander';

export interface Orbiter {
  root: THREE.Group;
  /** Where the tether is clipped and where you go back inside (world = local, the orbiter sits at the origin). */
  hatch: THREE.Vector3;
  antenna: THREE.Vector3;
  warningLight: THREE.Mesh;
  hatchLight: THREE.Mesh;
}

const metal = () => new THREE.MeshStandardMaterial({ color: '#b9bcc2', roughness: 0.55, metalness: 0.45 });

/** A small crew ship: a habitat, solar wings, an airlock on top, a docked lander, and a broken antenna. */
export function createOrbiter(): Orbiter {
  const root = new THREE.Group();
  const hull = metal();
  const dark = new THREE.MeshStandardMaterial({ color: '#4c5160', roughness: 0.6, metalness: 0.4 });
  const foil = new THREE.MeshStandardMaterial({ color: '#c9a24a', roughness: 0.3, metalness: 0.9 });

  const hab = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 9, 40), hull);
  hab.rotation.z = Math.PI / 2;
  const band1 = new THREE.Mesh(new THREE.CylinderGeometry(1.84, 1.84, 0.3, 40), dark);
  band1.rotation.z = Math.PI / 2; band1.position.x = 2.5;
  const band2 = band1.clone(); band2.position.x = -2.5;
  const foilWrap = new THREE.Mesh(new THREE.CylinderGeometry(1.82, 1.82, 2, 40), foil);
  foilWrap.rotation.z = Math.PI / 2;
  root.add(hab, band1, band2, foilWrap);

  // Airlock on top, with the hatch facing up.
  const lock = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 32), hull);
  lock.position.y = 2.6;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.09, 10, 32), dark);
  ring.rotation.x = Math.PI / 2; ring.position.y = 3.72;
  const hatchLight = new THREE.Mesh(new THREE.CircleGeometry(0.72, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 1.6, 0.7) }));
  hatchLight.rotation.x = -Math.PI / 2; hatchLight.position.y = 3.72;
  root.add(lock, ring, hatchLight);

  // Truss and solar wings.
  const truss = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 26), dark);
  root.add(truss);
  const panelMat = new THREE.MeshStandardMaterial({ color: '#1b2a55', metalness: 0.6, roughness: 0.25, emissive: '#060a18' });
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 9), panelMat);
    p.position.set(0, 0, s * 8.5);
    root.add(p);
  }

  // Docked lander at one end.
  const { root: lander } = createCapsule();
  lander.scale.setScalar(1.5);
  lander.rotation.z = -Math.PI / 2;
  lander.position.x = -6.1;
  root.add(lander);

  // The broken antenna: a bent mast, a cracked dish and jagged metal.
  const antennaBase = new THREE.Vector3(4.9, 1.2, 0.4);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8), hull);
  mast.position.copy(antennaBase).add(new THREE.Vector3(0.3, 1, 0));
  mast.rotation.z = -0.5;
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.9, 24, 8, 0, Math.PI * 1.4, 0, Math.PI * 0.32), new THREE.MeshStandardMaterial({ color: '#e8e8e8', side: THREE.DoubleSide, roughness: 0.5 }));
  dish.position.copy(antennaBase).add(new THREE.Vector3(0.9, 2.1, 0));
  dish.rotation.set(1.2, 0.3, -0.9);
  root.add(mast, dish);
  for (let i = 0; i < 6; i++) {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.4 + Math.random() * 0.3, 4), new THREE.MeshStandardMaterial({ color: '#b9bcc4', metalness: 0.8, roughness: 0.3 }));
    shard.position.copy(antennaBase).add(new THREE.Vector3(0.5 + Math.random() * 0.4, 1.7 + Math.random() * 0.4, (Math.random() - 0.5) * 0.4));
    shard.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    root.add(shard);
  }
  const warningLight = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.4, 0.2) }));
  warningLight.position.copy(antennaBase).add(new THREE.Vector3(0.1, 0.2, 0.3));
  root.add(warningLight);

  root.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { root, hatch: new THREE.Vector3(0, 3.9, 0), antenna: antennaBase.clone().add(new THREE.Vector3(0.6, 1.9, 0.2)), warningLight, hatchLight };
}
