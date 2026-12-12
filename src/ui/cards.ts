import { FATES, type FateDef } from '../data/fates';
import type { WorldData } from '../data/worlds';
import type { DescentMethod } from '../core/run';

export interface Action {
  label: string;
  primary?: boolean;
  onClick: () => void;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const KIND_LABEL = { death: 'Fatal', survival: 'Survived', discovery: 'Discovery' } as const;

/** Everything drawn in HTML over the canvas: top bar, help strip, cards, toasts, labels. */
export class UI {
  private top: HTMLElement;
  private helpEl: HTMLElement;
  private modal: HTMLElement;
  private toasts: HTMLElement;
  private labelEl: HTMLElement;
  private onModalChange: (open: boolean) => void = () => {};
  click: () => void = () => {};

  constructor(private root: HTMLElement) {
    root.insertAdjacentHTML('beforeend', `
      <header class="topbar" hidden></header>
      <div class="help" hidden></div>
      <div class="hover-label" hidden></div>
      <div class="toasts" aria-live="polite"></div>
      <div class="modal-layer" hidden></div>`);
    this.top = root.querySelector('.topbar')!;
    this.helpEl = root.querySelector('.help')!;
    this.labelEl = root.querySelector('.hover-label')!;
    this.toasts = root.querySelector('.toasts')!;
    this.modal = root.querySelector('.modal-layer')!;
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.modal.hidden) {
        const close = this.modal.querySelector<HTMLButtonElement>('[data-close]');
        close?.click();
      }
    });
  }

  /** Called with true while a card is open (the game pauses input). */
  onModal(fn: (open: boolean) => void): void {
    this.onModalChange = fn;
  }

  get modalOpen(): boolean {
    return !this.modal.hidden;
  }

  topBar(s: { clone: number; found: number; total: number; muted: boolean; onMute: () => void; onFates: () => void } | null): void {
    if (!s) { this.top.hidden = true; return; }
    this.top.hidden = false;
    this.top.innerHTML = `
      <div class="brand">PLANET FATES</div>
      <div class="stat"><span class="k">Astronaut</span><span class="v">#${String(s.clone).padStart(3, '0')}</span></div>
      <button class="stat stat-btn" data-fates aria-label="Open the fate collection: ${s.found} of ${s.total} found"><span class="k">Fates found</span><span class="v">${s.found} / ${s.total}</span></button>
      <button class="icon-btn" data-mute aria-pressed="${s.muted}" aria-label="${s.muted ? 'Turn sound on' : 'Turn sound off'}">${s.muted ? 'Sound off' : 'Sound on'}</button>`;
    this.top.querySelector('[data-mute]')!.addEventListener('click', s.onMute);
    this.top.querySelector('[data-fates]')!.addEventListener('click', () => { this.click(); s.onFates(); });
  }

  help(text: string | null): void {
    this.helpEl.hidden = !text;
    if (text) this.helpEl.innerHTML = text;
  }

  label(text: string | null, x = 0, y = 0, sub = ''): void {
    this.labelEl.hidden = !text;
    if (!text) return;
    this.labelEl.innerHTML = `<b>${esc(text)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`;
    this.labelEl.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }

  private open(html: string, actions: Action[], cls = ''): HTMLElement {
    this.modal.hidden = false;
    this.modal.innerHTML = `<div class="card ${cls}" role="dialog" aria-modal="true" aria-labelledby="card-title">${html}
      <div class="actions">${actions.map((a, i) => `<button class="btn ${a.primary ? 'primary' : ''}" data-i="${i}" ${a.primary ? '' : 'data-close'}>${esc(a.label)}</button>`).join('')}</div></div>`;
    this.modal.querySelectorAll<HTMLButtonElement>('.actions button').forEach((b) => {
      b.addEventListener('click', () => { this.click(); actions[Number(b.dataset.i)].onClick(); });
    });
    const primary = this.modal.querySelector<HTMLButtonElement>('.btn.primary') ?? this.modal.querySelector<HTMLButtonElement>('.btn');
    primary?.focus({ preventScroll: true });
    (this.modal.firstElementChild as HTMLElement).scrollTop = 0;
    this.onModalChange(true);
    return this.modal.firstElementChild as HTMLElement;
  }

  close(): void {
    if (this.modal.hidden) return;
    this.modal.hidden = true;
    this.modal.innerHTML = '';
    this.onModalChange(false);
  }

  title(info: { clone: number; found: number; total: number }, onStart: () => void): void {
    const returning = info.found > 0 || info.clone > 1;
    this.open(`
      <p class="eyebrow">A short game about real science</p>
      <h1 id="card-title" class="title">Planet Fates</h1>
      <p class="lede">You are an astronaut who can reach other worlds. Pick one, try to land, step outside, and find out what would <em>really</em> happen to you.</p>
      ${returning ? `<p class="small">Astronaut #${String(info.clone).padStart(3, '0')} reporting for duty. ${info.found} of ${info.total} fates found so far.</p>` : ''}
      <p class="small muted">Best with sound on. Every fact links to its source.</p>`,
      [{ label: returning ? 'Continue' : 'Start', primary: true, onClick: onStart }], 'title-card');
  }

  briefing(w: WorldData, onLaunch: (m: DescentMethod) => void, onClose: () => void): void {
    const pressure = w.surfacePressureBar === null ? 'No surface'
      : w.surfacePressureBar < 0.05 ? `${(w.surfacePressureBar * 1000).toFixed(0)} mbar (${(w.surfacePressureBar / 1.013 * 100).toFixed(1)}% of Earth's)`
      : `${w.surfacePressureBar} bar`;
    const danger = '●'.repeat(w.danger) + '○'.repeat(5 - w.danger);
    let method: DescentMethod = 'capsule';
    const card = this.open(`
      <p class="eyebrow">Mission briefing</p>
      <h2 id="card-title">${esc(w.name)}</h2>
      <p class="lede">${esc(w.tagline)}</p>
      <dl class="stats">
        <div><dt>Gravity</dt><dd>${(w.gravity / 9.81).toFixed(2)} g <span>${w.gravity} m/s²</span></dd></div>
        <div><dt>Air pressure</dt><dd>${pressure}</dd></div>
        <div><dt>Average temperature</dt><dd>${w.meanTempC === null ? 'Varies wildly' : `${w.meanTempC} °C`}</dd></div>
        <div><dt>Air</dt><dd>${esc(w.atmosphere)}</dd></div>
        <div><dt>Danger</dt><dd class="danger" aria-label="${w.danger} out of 5">${danger}</dd></div>
      </dl>
      <fieldset class="methods">
        <legend>How do you go down?</legend>
        ${w.surfaceDensity > 0 ? `
        <label class="method"><input type="radio" name="method" value="capsule" checked>
          <span><b>Landing capsule</b><small>Heat shield, parachute and landing rockets. You fly it.</small></span></label>
        <label class="method"><input type="radio" name="method" value="suit">
          <span><b>Just your spacesuit</b><small>Jump from orbit. How hard can it be?</small></span></label>` : `
        <label class="method"><input type="radio" name="method" value="capsule" checked>
          <span><b>Landing craft</b><small>Rockets and a parachute. With no air there is no entry heat, so no heat shield.</small></span></label>
        <label class="method disabled"><input type="radio" name="method" value="suit" disabled>
          <span><b>Just your spacesuit</b><small>Not here. With no air to slow you down, jumping off your ship just leaves you orbiting beside it.</small></span></label>`}
      </fieldset>
      <p class="small muted">You start on a spacewalk outside your ship.</p>`,
      [{ label: 'Back', onClick: () => { this.close(); onClose(); } },
       { label: 'Launch', primary: true, onClick: () => { this.close(); onLaunch(method); } }], 'briefing');
    card.querySelectorAll<HTMLInputElement>('input[name=method]').forEach((r) => r.addEventListener('change', () => { method = r.value as DescentMethod; }));
  }

  fateCard(f: FateDef, o: { isNew: boolean; found: number; total: number; footer?: string; actions: Action[] }): void {
    this.open(`
      <div class="fate-head">
        <span class="badge ${f.kind}">${KIND_LABEL[f.kind]}</span>
        ${o.isNew ? '<span class="badge new">New fate</span>' : ''}
        <span class="count">${o.found} / ${o.total} found</span>
      </div>
      <h2 id="card-title">${esc(f.title)}</h2>
      <p class="lede">${esc(f.blurb)}</p>
      <ol class="timeline">${f.timeline.map((l) => `<li><span class="t">${esc(l.t)}</span><span>${esc(l.text)}</span></li>`).join('')}</ol>
      <h3>What's true</h3>
      <ul class="facts">${f.facts.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <p class="sources">Sources: ${f.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label)}</a>`).join(' · ')}</p>
      ${o.footer ? `<p class="footer-note">${esc(o.footer)}</p>` : ''}`,
      o.actions, `fate ${f.kind}`);
  }

  collection(found: Set<string>, onOpen: (f: FateDef) => void): void {
    const groups: { title: string; ids: FateDef[] }[] = [];
    const add = (title: string, pred: (f: FateDef) => boolean) => groups.push({ title, ids: FATES.filter(pred) });
    add('Spacewalks and entry', (f) => f.world === 'any');
    add('Mars', (f) => f.world === 'mars');
    add('The Moon', (f) => f.world === 'moon');
    const tile = (f: FateDef) => found.has(f.id)
      ? `<button class="tile ${f.kind}" data-id="${f.id}"><span class="badge ${f.kind}">${KIND_LABEL[f.kind]}</span><b>${esc(f.title)}</b></button>`
      : `<div class="tile locked"><span class="badge">Locked</span><b>???</b><small>${esc(f.hint)}</small></div>`;
    const card = this.open(`
      <p class="eyebrow">Fate collection</p>
      <h2 id="card-title">${found.size} of ${FATES.length} fates found</h2>
      ${groups.map((g) => `<h3>${esc(g.title)} · ${g.ids.filter((f) => found.has(f.id)).length}/${g.ids.length}</h3><div class="tiles">${g.ids.map(tile).join('')}</div>`).join('')}`,
      [{ label: 'Close', primary: true, onClick: () => this.close() }], 'collection');
    card.querySelectorAll<HTMLButtonElement>('.tile[data-id]').forEach((b) => b.addEventListener('click', () => { this.click(); onOpen(FATES.find((f) => f.id === b.dataset.id)!); }));
  }

  message(title: string, bodyHtml: string, actions: Action[]): void {
    this.open(`<h2 id="card-title">${esc(title)}</h2>${bodyHtml}`, actions);
  }

  toast(f: FateDef, isNew: boolean, onReadMore: () => void): void {
    const el = document.createElement('div');
    el.className = `toast ${f.kind}`;
    el.innerHTML = `<span class="badge ${f.kind}">${isNew ? 'New fate' : KIND_LABEL[f.kind]}</span>
      <b>${esc(f.title)}</b><span class="blurb">${esc(f.blurb)}</span>
      <button class="btn small">Read more</button>`;
    el.querySelector('button')!.addEventListener('click', () => { el.remove(); onReadMore(); });
    this.toasts.append(el);
    while (this.toasts.children.length > 3) this.toasts.firstElementChild!.remove();
    setTimeout(() => el.classList.add('out'), 9000);
    setTimeout(() => el.remove(), 9600);
  }

  clearToasts(): void {
    this.toasts.innerHTML = '';
  }

  /** A short centred caption (stage intros, subtitles during a fate). */
  caption(text: string | null, kind: 'intro' | 'subtitle' = 'subtitle'): void {
    let el = this.root.querySelector<HTMLElement>('.caption');
    if (!el) {
      el = document.createElement('div');
      el.className = 'caption';
      el.setAttribute('aria-live', 'polite');
      this.root.append(el);
    }
    el.className = `caption ${kind}`;
    el.hidden = !text;
    if (text) el.innerHTML = text;
  }
}
