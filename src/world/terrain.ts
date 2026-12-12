import * as THREE from 'three';
import { mulberry32 } from './noise';

export type HeightFn = (x: number, z: number) => number;
/** Sets `out` to the ground colour at a point. slope: 0 = flat, 1 = vertical. */
export type ColorFn = (x: number, z: number, slope: number, out: THREE.Color) => void;

/** A square heightfield centred on the origin, vertex-coloured. */
export function buildTerrain(size: number, segments: number, height: HeightFn, color: ColorFn, roughness = 0.97): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    color(pos.getX(i), pos.getZ(i), 1 - nrm.getY(i), c);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0 }));
  mesh.receiveShadow = true;
  return mesh;
}

/** Scattered rocks, mostly small, keeping clear of the given spots. */
export function buildRocks(count: number, radius: number, seed: number, height: HeightFn, color: string, clear: { x: number; z: number; r: number }[] = []): THREE.InstancedMesh {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const p = geo.attributes.position;
  const rand = mulberry32(seed);
  for (let i = 0; i < p.count; i++) {
    const s = 0.75 + rand() * 0.5;
    p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.7, p.getZ(i) * s);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.92 }), count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  let placed = 0;
  for (let tries = 0; placed < count && tries < count * 4; tries++) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * radius;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (clear.some((c) => Math.hypot(x - c.x, z - c.z) < c.r)) continue;
    const size = 0.08 + Math.pow(rand(), 4) * 1.6;
    v.set(x, height(x, z) + size * 0.15, z);
    q.setFromEuler(e.set(rand() * 6, rand() * 6, rand() * 6));
    sc.set(size * (0.7 + rand() * 0.6), size, size * (0.7 + rand() * 0.6));
    mesh.setMatrixAt(placed++, m.compose(v, q, sc));
  }
  mesh.count = placed;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
