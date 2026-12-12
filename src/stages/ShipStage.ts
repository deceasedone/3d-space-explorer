import * as THREE from 'three';
import type { Game } from '../core/Game';
import type { Stage } from '../core/Stage';
import { WORLDS, type WorldId } from '../data/worlds';
import { makePlanet } from '../world/planet';
import { createStars, glowSprite } from '../world/stars';

/** Planets are drawn bigger than their squashed orbits would suggest, so they are easy to see and click. */
const SIZE = 1.8;

interface Body {
  id: WorldId;
  pivot: THREE.Object3D;   // rotates around the sun or the parent
  holder: THREE.Object3D;  // sits on the orbit; the planet and pick sphere live here
  planet: THREE.Group;
  pick: THREE.Mesh;
  period: number;
}

/** The ship view: a squashed, slowly turning solar system. Pick a world to visit. */
export class ShipStage implements Stage {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, 1, 0.1, 3000);
  bloom = 0.55;
  persistent = true;
  private bodies: Body[] = [];
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2(9, 9);
  private pointerPx = { x: 0, y: 0 };
  private hovered: Body | null = null;
  private yaw = 0.6;
  private pitch = 1.0;
  private dist = 92;
  private time = 0;
  private markers: THREE.Mesh[] = [];
  private downAt: { x: number; y: number } | null = null;
  private listeners: [string, EventListener][] = [];
  private tags: { body: Body; el: HTMLButtonElement }[] = [];
  private playable: Body[] = [];
  private tmp = new THREE.Vector3();

  constructor(private game: Game) {
    this.scene.background = new THREE.Color('#020308');
    this.scene.add(createStars());
    const sun = new THREE.Mesh(new THREE.SphereGeometry(2.6, 48, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.8) }));
    sun.add(glowSprite('#ffb85c', 9, 0.9));
    this.scene.add(sun);
    this.scene.add(new THREE.PointLight('#fff1dc', 3, 0, 0));
    this.scene.add(new THREE.AmbientLight('#6a7aa0', 0.25));

    const byId = new Map<WorldId, Body>();
    let seed = 3;
    for (const w of Object.values(WORLDS)) {
      const o = w.orbit;
      const pivot = new THREE.Object3D();
      const holder = new THREE.Object3D();
      const parentOrbit = o.parent ? WORLDS[o.parent].orbit : null;
      // Moons sit just outside their (enlarged) planet, and outside its rings.
      holder.position.x = parentOrbit ? parentOrbit.size * SIZE * (parentOrbit.rings ? 2.4 : 1) + o.radius : o.radius;
      pivot.add(holder);
      pivot.rotation.y = (seed * 2.399) % (Math.PI * 2);
      const planet = makePlanet({ radius: o.size * SIZE, color: o.color, seed: seed++, bands: o.bands, rings: o.rings, mars: w.id === 'mars', atmosphere: w.surfaceDensity > 0.5 || w.id === 'mars' ? o.color : undefined });
      holder.add(planet);
      const pick = new THREE.Mesh(new THREE.SphereGeometry(Math.max(o.size * SIZE * 1.5, 1.2), 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
      holder.add(pick);
      const body: Body = { id: w.id, pivot, holder, planet, pick, period: o.period };
      pick.userData.body = body;
      byId.set(w.id, body);
      this.bodies.push(body);
    }
    for (const b of this.bodies) {
      const parent = WORLDS[b.id].orbit.parent;
      (parent ? byId.get(parent)!.holder : this.scene).add(b.pivot);
      if (!parent) this.scene.add(orbitLine(WORLDS[b.id].orbit.radius));
    }

    // A pulsing ring around every world you can visit.
    for (const b of this.bodies) {
      if (!WORLDS[b.id].playable) continue;
      const size = Math.max(WORLDS[b.id].orbit.size * SIZE * 1.4, 0.7);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(size, size * 1.13, 64),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.4, 0.5), transparent: true, side: THREE.DoubleSide, depthWrite: false }),
      );
      b.holder.add(ring);
      this.markers.push(ring);
      this.playable.push(b);
    }
  }

  enter(): void {
    const canvas = this.game.input.canvasElement;
    const on = (type: string, fn: EventListener) => { canvas.addEventListener(type, fn); this.listeners.push([type, fn]); };
    on('pointermove', ((e: PointerEvent) => {
      this.pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      this.pointerPx = { x: e.clientX, y: e.clientY };
    }) as EventListener);
    on('pointerdown', ((e: PointerEvent) => { this.downAt = { x: e.clientX, y: e.clientY }; }) as EventListener);
    on('pointerup', ((e: PointerEvent) => {
      const d = this.downAt;
      this.downAt = null;
      if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || this.game.ui.modalOpen) return;
      if (this.hovered) this.select(this.hovered.id);
    }) as EventListener);
    this.game.ui.help('Drag to look around · Scroll to zoom · Click a highlighted world to visit it');
    for (const body of this.playable) {
      const w = WORLDS[body.id];
      const el = document.createElement('button');
      el.className = 'world-tag';
      el.innerHTML = `<b>${w.name}</b><span>Visit</span>`;
      el.setAttribute('aria-label', `Visit ${w.name}`);
      el.addEventListener('click', () => this.select(body.id));
      document.getElementById('ui')!.append(el);
      this.tags.push({ body, el });
    }
  }

  private select(id: WorldId): void {
    this.game.sfx.click();
    const w = WORLDS[id];
    if (w.playable) { this.game.openBriefing(id); return; }
    this.game.ui.message(`${w.name}: locked for now`,
      `<p class="lede">${w.tagline}</p><p>You can visit <b>${Object.values(WORLDS).filter((x) => x.playable).map((x) => x.name).join('</b> and <b>')}</b> so far. ${w.name} is coming in a later update.</p>`,
      [{ label: 'OK', primary: true, onClick: () => this.game.ui.close() }]);
  }

  update(dt: number): void {
    this.time += dt;
    for (const b of this.bodies) {
      b.pivot.rotation.y += (dt * Math.PI * 2) / b.period;
      b.planet.rotation.y += dt * 0.25;
    }
    const drag = this.game.input.takeDrag();
    this.yaw -= drag.x * 0.005;
    this.pitch = THREE.MathUtils.clamp(this.pitch - drag.y * 0.005, 0.15, 1.45);
    this.dist = THREE.MathUtils.clamp(this.dist * (1 + this.game.input.takeWheel() * 0.08), 18, 130);
    this.yaw += dt * 0.02;
    this.camera.position.setFromSphericalCoords(this.dist, this.pitch, this.yaw);
    this.camera.lookAt(0, 0, 0);

    for (const { body, el } of this.tags) {
      body.holder.getWorldPosition(this.tmp).project(this.camera);
      el.hidden = !(this.tmp.z < 1) || this.game.ui.modalOpen;
      // Moons sit next to their planet, so their tag goes below to avoid overlapping.
      const below = WORLDS[body.id].orbit.parent ? 16 : -14;
      el.style.transform = `translate(${((this.tmp.x + 1) / 2) * innerWidth + 22}px, ${((1 - this.tmp.y) / 2) * innerHeight + below}px)`;
    }
    const pulse = 1 + Math.sin(this.time * 3) * 0.12;
    for (const m of this.markers) {
      m.scale.setScalar(pulse);
      m.quaternion.copy(this.camera.quaternion);
    }

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.game.ui.modalOpen ? undefined : this.raycaster.intersectObjects(this.bodies.map((b) => b.pick), false)[0];
    this.hovered = (hit?.object.userData.body as Body | undefined) ?? null;
    this.game.input.canvasElement.style.cursor = this.hovered ? 'pointer' : 'grab';
    if (this.hovered) {
      const w = WORLDS[this.hovered.id];
      this.game.ui.label(w.name, this.pointerPx.x, this.pointerPx.y, w.playable ? 'Click to visit' : 'Coming later');
    } else {
      this.game.ui.label(null);
    }
  }

  exit(): void {
    const canvas = this.game.input.canvasElement;
    for (const [type, fn] of this.listeners) canvas.removeEventListener(type, fn);
    this.listeners = [];
    for (const t of this.tags) t.el.remove();
    this.tags = [];
    canvas.style.cursor = '';
    this.game.ui.label(null);
  }
}

function orbitLine(r: number): THREE.LineLoop {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
  }
  return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#3a4560', transparent: true, opacity: 0.55 }));
}
