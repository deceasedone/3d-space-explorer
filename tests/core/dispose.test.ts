import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { disposeObject } from '../../src/core/dispose';

describe('disposeObject', () => {
  it('frees geometries, materials and their textures', () => {
    const scene = new THREE.Scene();
    const tex = new THREE.Texture();
    const geo = new THREE.BoxGeometry();
    const mat = new THREE.MeshStandardMaterial({ map: tex });
    const pts = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial());
    scene.add(new THREE.Mesh(geo, mat), pts);
    const freed: string[] = [];
    geo.addEventListener('dispose', () => freed.push('geometry'));
    mat.addEventListener('dispose', () => freed.push('material'));
    tex.addEventListener('dispose', () => freed.push('texture'));
    pts.geometry.addEventListener('dispose', () => freed.push('points'));
    disposeObject(scene);
    expect(freed.sort()).toEqual(['geometry', 'material', 'points', 'texture']);
  });

  it('frees shader uniform textures and handles material arrays once each', () => {
    const tex = new THREE.Texture();
    const shader = new THREE.ShaderMaterial({ uniforms: { uMap: { value: tex } } });
    const shared = new THREE.MeshBasicMaterial();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), [shader, shared, shared]);
    let texFreed = 0, sharedFreed = 0;
    tex.addEventListener('dispose', () => texFreed++);
    shared.addEventListener('dispose', () => sharedFreed++);
    disposeObject(mesh);
    expect(texFreed).toBe(1);
    expect(sharedFreed).toBe(1);
  });

  it('frees light shadow maps', () => {
    const scene = new THREE.Scene();
    const sun = new THREE.DirectionalLight();
    sun.castShadow = true;
    scene.add(sun);
    let shadowFreed = 0;
    const original = sun.shadow.dispose.bind(sun.shadow);
    sun.shadow.dispose = () => { shadowFreed++; original(); };
    disposeObject(scene);
    expect(shadowFreed).toBe(1);
  });
});
