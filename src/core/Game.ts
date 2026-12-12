import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FATES, getFate } from '../data/fates';
import { WORLDS, type WorldId } from '../data/worlds';
import { Sfx } from '../audio/sfx';
import { UI } from '../ui/cards';
import { Effects } from '../ui/effects';
import { Input } from './input';
import { Run, type DescentMethod } from './run';
import { Save, type StorageLike } from './save';
import { Sequencer } from './sequencer';
import { disposeObject } from './dispose';
import type { Stage, StageId } from './Stage';

export type StageFactory = (game: Game) => Stage;

function safeStorage(): StorageLike | null {
  try { return window.localStorage; } catch { return null; }
}

export class Game {
  readonly renderer: THREE.WebGLRenderer;
  readonly composer: EffectComposer;
  private renderPass: RenderPass;
  private bloom: UnrealBloomPass;
  readonly save = new Save(safeStorage());
  readonly input: Input;
  readonly sfx = new Sfx();
  readonly ui: UI;
  readonly fx: Effects;
  run: Run | null = null;
  stageId: StageId = 'ship';
  private stage: Stage | null = null;
  private factories: Partial<Record<StageId, StageFactory>> = {};
  /** True while a terminal fate is playing out or shown: stage logic stops, rendering continues. */
  frozen = false;
  /** Playtests set this: the loop keeps rendering but only debugStep() advances the game. */
  manual = false;
  private transitions = new Sequencer();
  private timer = new THREE.Timer();
  readonly totalFates = FATES.length;
  /** Honour the OS 'reduce motion' setting: no camera shake. */
  readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
    this.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.5, 0.82);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.input = new Input(canvas);
    this.fx = new Effects(uiRoot, canvas);
    this.ui = new UI(uiRoot);
    this.ui.click = () => this.sfx.click();
    this.ui.onModal((open) => { this.input.enabled = !open; });
    addEventListener('resize', () => this.resize());
    this.resize();
  }

  register(id: StageId, f: StageFactory): void {
    this.factories[id] = f;
  }

  start(): void {
    this.setStage('ship');
    this.ui.title({ clone: this.save.clone, found: this.save.found.size, total: this.totalFates }, () => {
      this.sfx.unlock();
      this.ui.close();
      this.refreshTopBar();
    });
    this.renderer.setAnimationLoop(() => this.frame());
  }

  refreshTopBar(): void {
    this.ui.topBar({
      clone: this.save.clone, found: this.save.found.size, total: this.totalFates, muted: this.sfx.muted,
      onMute: () => { this.sfx.unlock(); this.sfx.setMuted(!this.sfx.muted); this.refreshTopBar(); },
      onFates: () => this.openCollection(),
    });
  }

  private frame(): void {
    // Clamp frame time so a hidden tab or a slow frame never teleports the simulation.
    this.timer.update();
    const dt = Math.min(this.timer.getDelta(), 0.1);
    if (!this.manual) {
      // Cards pause the game: reading a fate never costs you a landing.
      if (this.stage && !this.frozen && !this.ui.modalOpen) this.stage.update(dt);
      this.input.endFrame();
    }
    this.composer.render();
  }

  /** Advance the game by fixed 1/60 s steps without waiting for the browser (playtests, debugging). */
  debugStep(seconds: number): void {
    for (let t = 0; t < seconds; t += 1 / 60) {
      if (this.stage && !this.frozen) this.stage.update(1 / 60);
      this.input.endFrame();
    }
    this.composer.render();
  }

  private resize(): void {
    const w = innerWidth, h = innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.composer.setSize(w, h);
    if (this.stage) {
      this.stage.camera.aspect = w / h;
      this.stage.camera.updateProjectionMatrix();
    }
  }

  private setStage(id: StageId): void {
    this.stage?.exit();
    if (this.stage && !this.stage.persistent) disposeObject(this.stage.scene);
    this.sfx.stopAll();
    this.fx.reset();
    this.ui.help(null);
    this.ui.caption(null);
    this.ui.label(null);
    const make = this.factories[id];
    if (!make) throw new Error(`No stage registered: ${id}`);
    this.stageId = id;
    this.stage = make(this);
    this.renderPass.scene = this.stage.scene;
    this.renderPass.camera = this.stage.camera;
    this.bloom.strength = this.stage.bloom ?? 0.6;
    this.frozen = false;
    this.resize();
    this.stage.enter();
  }

  /** Fade through black into another stage. */
  goto(id: StageId): Promise<void> {
    // Queued, never dropped: a stage asking to move on mid-fade still gets there.
    return this.transitions.run(async () => {
      this.frozen = true;
      await this.fx.fadeBlack(1, 350);
      this.setStage(id);
      this.fx.set({ black: 1 });
      await this.fx.fadeBlack(0, 450);
    });
  }

  get transitioning(): boolean {
    return this.transitions.busy;
  }

  startRun(world: WorldId, method: DescentMethod): void {
    this.run = new Run(world, method);
    this.ui.clearToasts();
    void this.goto('orbit');
  }

  openBriefing(world: WorldId): void {
    this.ui.briefing(WORLDS[world], (m) => this.startRun(world, m), () => {});
  }

  /**
   * Record a fate. Terminal fates freeze the stage and show the fate card; the rest show a toast.
   * Returns false if the run already ended or this fate was already found this run.
   */
  fate(id: string): boolean {
    if (!this.run || !this.run.trigger(id)) return false;
    const f = getFate(id);
    const isNew = this.save.discover(id);
    this.refreshTopBar();
    if (!f.terminal) {
      this.sfx.chime();
      this.ui.toast(f, isNew, () => this.ui.fateCard(f, {
        isNew, found: this.save.found.size, total: this.totalFates,
        actions: [{ label: 'Continue', primary: true, onClick: () => this.ui.close() }],
      }));
      return true;
    }
    this.frozen = true;
    this.sfx.stopAll();
    const lost = this.save.clone;
    const next = this.save.nextClone();
    this.refreshTopBar();
    const world = this.run.world;
    this.ui.help(null);
    this.ui.caption(null);
    this.ui.fateCard(f, {
      isNew, found: this.save.found.size, total: this.totalFates,
      footer: `Astronaut #${String(lost).padStart(3, '0')} did not make it. Astronaut #${String(next).padStart(3, '0')} is suiting up.`,
      actions: [
        { label: 'Back to ship', onClick: () => { this.ui.close(); this.run = null; void this.goto('ship'); } },
        { label: 'Try again', primary: true, onClick: () => { this.ui.close(); this.run = null; void this.goto('ship').then(() => this.openBriefing(world)); } },
      ],
    });
    return true;
  }

  /** All fates, grouped by world: found ones open their card, locked ones show a hint. */
  openCollection(): void {
    if (this.ui.modalOpen) return;
    this.ui.collection(this.save.found, (f) => this.ui.fateCard(f, {
      isNew: false, found: this.save.found.size, total: this.totalFates,
      actions: [{ label: 'Back to fates', onClick: () => { this.ui.close(); this.openCollection(); } }, { label: 'Close', primary: true, onClick: () => this.ui.close() }],
    }));
  }

  /** The player got back to orbit alive. */
  completeRun(): void {
    if (!this.run) return;
    this.frozen = true;
    this.sfx.stopAll();
    const found = this.run.found.map((id) => `<li>${getFate(id).title}</li>`).join('');
    this.ui.message('Back in orbit',
      `<p class="lede">You made it off ${WORLDS[this.run.world].name} alive. Not every astronaut can say that.</p>
       <h3>Fates found on this trip</h3><ul class="facts">${found || '<li>None</li>'}</ul>`,
      [{ label: 'Back to ship', primary: true, onClick: () => { this.ui.close(); this.run = null; void this.goto('ship'); } }]);
  }
}
