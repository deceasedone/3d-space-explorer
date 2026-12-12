import * as THREE from 'three';

/** Free the GPU memory held by everything under `root`: geometries, materials and their textures. */
export function disposeObject(root: THREE.Object3D): void {
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  root.traverse((o) => {
    if ((o as THREE.Light).isLight) (o as THREE.Light).dispose(); // frees shadow maps
    const r = o as THREE.Mesh;
    r.geometry?.dispose();
    const m = r.material;
    if (Array.isArray(m)) m.forEach((x) => materials.add(x));
    else if (m) materials.add(m);
  });
  for (const m of materials) {
    for (const v of Object.values(m)) if (v instanceof THREE.Texture) textures.add(v);
    const uniforms = (m as THREE.ShaderMaterial).uniforms;
    if (uniforms) for (const u of Object.values(uniforms)) if (u.value instanceof THREE.Texture) textures.add(u.value);
    m.dispose();
  }
  for (const t of textures) t.dispose();
}
