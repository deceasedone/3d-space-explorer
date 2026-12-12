import type { EntryParams, EntryState } from '../physics/entry';
import type { DescentState } from '../physics/descent';

/** A HUD layer for one stage. Removed when the stage exits. */
export class Hud {
  readonly el: HTMLElement;

  constructor(root: HTMLElement, html: string) {
    this.el = document.createElement('div');
    this.el.className = 'hud';
    this.el.innerHTML = `${html}<div class="timescale"></div><div class="prompt" hidden></div><div class="warning" hidden></div>`;
    root.prepend(this.el);
  }

  q<T extends HTMLElement = HTMLElement>(sel: string): T {
    return this.el.querySelector(sel) as T;
  }

  set(sel: string, text: string): void {
    const e = this.q(sel);
    if (e.textContent !== text) e.textContent = text;
  }

  prompt(html: string | null): void {
    const p = this.q('.prompt');
    p.hidden = !html;
    if (html && p.innerHTML !== html) p.innerHTML = html;
  }

  warning(text: string | null): void {
    const w = this.q('.warning');
    w.hidden = !text;
    if (text) this.set('.warning', text);
  }

  timescale(n: number | null): void {
    this.set('.timescale', n && n > 1 ? `TIME ×${n}` : '');
  }

  bar(sel: string, frac: number, cls: 'ok' | 'warn' | 'bad'): void {
    const i = this.q(`${sel} i`);
    i.style.width = `${Math.round(Math.min(Math.max(frac, 0), 1) * 100)}%`;
    i.style.background = `var(--${cls})`;
  }

  destroy(): void {
    this.el.remove();
  }
}

const RANGE = 30; // the gauge shows 0° (top) to -30° (bottom)
const pct = (angle: number) => `${(Math.min(Math.max(-angle, 0), RANGE) / RANGE) * 100}%`;

export class EntryHud extends Hud {
  constructor(root: HTMLElement, private p: EntryParams, suitOnly: boolean) {
    super(root, `
      <div class="panel gauge">
        <div class="row"><span class="k">ENTRY ANGLE</span><span class="angle">0°</span></div>
        <div class="label-shallow">↑ shallow: skip off</div>
        <div class="scale">
          <div class="band" style="top:${pct(p.corridor[1])};height:calc(${pct(p.corridor[0])} - ${pct(p.corridor[1])})"></div>
          ${[0, -10, -20, -30].map((a) => `<span class="tick" style="top:${pct(a)}">${a}°</span>`).join('')}
          <div class="marker"></div>
        </div>
        <div class="label-steep">↓ steep: burn up</div>
      </div>
      <div class="panel tape">
        <div class="row"><span class="k">SPEED</span><span class="speed"></span></div>
        <div class="row"><span class="k">${suitOnly ? 'SUIT HEAT' : 'HEAT SHIELD LOAD'}</span><span class="heatv"></span></div>
        <div class="bar heat"><i></i></div>
        <div class="row"><span class="k">BRAKING FORCE</span><span class="gv"></span></div>
        <div class="row"><span class="k">SKIP RISK</span><span class="skipv"></span></div>
        <div class="bar skip"><i></i></div>
      </div>`);
  }

  update(s: EntryState, speedKmh: number): void {
    const [steep, shallow] = this.p.corridor;
    const inBand = s.angle >= steep && s.angle <= shallow;
    this.set('.angle', `${s.angle.toFixed(1)}°`);
    const m = this.q('.marker');
    m.style.top = pct(s.angle);
    m.classList.toggle('out', !inBand);
    this.set('.speed', `${Math.round(speedKmh).toLocaleString('en-US')} km/h`);
    this.set('.heatv', `${Math.round(s.heat * 100)}%`);
    this.bar('.heat', s.heat, s.heat > 0.8 ? 'bad' : s.heat > 0.55 ? 'warn' : 'ok');
    this.set('.gv', `${s.g.toFixed(1)} g`);
    this.set('.skipv', `${Math.round(s.skip * 100)}%`);
    this.bar('.skip', s.skip, s.skip > 0.5 ? 'bad' : 'warn');
    this.warning(s.angle < steep ? 'TOO STEEP: OVERHEATING' : s.angle > shallow ? 'TOO SHALLOW: SKIPPING OFF' : null);
  }
}

export class DescentHud extends Hud {
  constructor(root: HTMLElement) {
    super(root, `
      <div class="panel tape">
        <div class="row"><span class="k">ALTITUDE</span></div>
        <div class="big alt"></div>
        <div class="row" style="margin-top:8px"><span class="k">FALLING AT</span></div>
        <div class="big vel"></div>
        <div class="row"><span class="k">SAFE LANDING</span><span>≤ 5 m/s</span></div>
        <div class="row" style="margin-top:8px"><span class="k">ROCKET FUEL</span><span class="fuelv"></span></div>
        <div class="bar fuel"><i></i></div>
        <div class="row"><span class="k">PARACHUTE</span><span class="chutev"></span></div>
        <div class="row"><span class="k">ROCKETS STOP YOU IN</span><span class="stopv"></span></div>
      </div>`);
  }

  update(s: DescentState, fuelMax: number, stoppingDistance: number): void {
    this.set('.alt', s.alt >= 1000 ? `${(s.alt / 1000).toFixed(2)} km` : `${Math.round(s.alt)} m`);
    const v = this.q('.vel');
    v.textContent = `${s.v.toFixed(s.v < 20 ? 1 : 0)} m/s`;
    v.className = `big vel ${s.v <= 5 ? 'ok' : s.v <= 15 ? 'warn' : 'bad'}`;
    this.set('.fuelv', `${Math.round((s.fuel / fuelMax) * 100)}%`);
    this.bar('.fuel', s.fuel / fuelMax, s.fuel / fuelMax < 0.25 ? 'bad' : 'ok');
    this.set('.chutev', s.chute === 'stowed' ? 'Packed' : s.chute === 'open' ? 'Open' : 'Released');
    this.set('.stopv', Number.isFinite(stoppingDistance) ? `${Math.round(stoppingDistance)} m` : '—');
  }
}

export class SuitHud extends Hud {
  constructor(root: HTMLElement) {
    super(root, `
      <div class="panel suit">
        <div class="row"><span class="k">LOCAL TIME</span><span class="clock"></span></div>
        <div class="row"><span class="k">OUTSIDE</span><span class="outside"></span></div>
        <div class="row"><span class="k">SUIT PRESSURE</span><span class="pressure ok">Sealed</span></div>
        <div class="row"><span class="k">OXYGEN</span><span class="o2 ok"></span></div>
        <div class="row"><span class="k">RADIATION DOSE</span><span class="rad"></span></div>
        <div class="row"><span class="k">LANDER POWER</span><span class="power"></span></div>
        <div class="bar power"><i></i></div>
      </div>`);
  }

  update(d: { clock: string; outsideC: number; pressure: 'Sealed' | 'LEAK' | 'NONE'; o2: number; radUsv: number; power: number }): void {
    this.set('.clock', d.clock);
    this.set('.outside', `${Math.round(d.outsideC)} °C`);
    const p = this.q('.pressure');
    p.textContent = d.pressure === 'Sealed' ? 'Sealed' : d.pressure === 'LEAK' ? 'LEAKING' : 'NONE';
    p.className = `pressure ${d.pressure === 'Sealed' ? 'ok' : 'bad'}`;
    const o = this.q('.o2');
    o.textContent = `${Math.round(d.o2)}%`;
    o.className = `o2 ${d.o2 > 50 ? 'ok' : d.o2 > 15 ? 'warn' : 'bad'}`;
    this.set('.rad', `${Math.round(d.radUsv)} µSv`);
    this.set('.power', `${Math.round(d.power * 100)}%`);
    this.bar('.power', d.power, d.power < 0.25 ? 'bad' : d.power < 0.5 ? 'warn' : 'ok');
  }
}

export class MoonHud extends Hud {
  constructor(root: HTMLElement) {
    super(root, `
      <div class="panel suit">
        <div class="row"><span class="k">MISSION TIME</span><span class="clock"></span></div>
        <div class="row"><span class="k">GROUND</span><span class="ground"></span></div>
        <div class="row"><span class="k">SUIT PRESSURE</span><span class="pressure ok">Sealed</span></div>
        <div class="row"><span class="k">OXYGEN</span><span class="o2 ok"></span></div>
        <div class="row"><span class="k">SUIT HEATER</span><span class="heaterv"></span></div>
        <div class="bar heater"><i></i></div>
      </div>`);
  }

  update(d: { clock: string; shadow: boolean; pressure: 'Sealed' | 'NONE'; o2: number; heater: number }): void {
    this.set('.clock', d.clock);
    const g = this.q('.ground');
    g.textContent = d.shadow ? 'Permanent shadow · −248 °C' : 'In sunlight';
    g.className = `ground ${d.shadow ? 'bad' : ''}`;
    const p = this.q('.pressure');
    p.textContent = d.pressure === 'Sealed' ? 'Sealed' : 'NONE';
    p.className = `pressure ${d.pressure === 'Sealed' ? 'ok' : 'bad'}`;
    const o = this.q('.o2');
    o.textContent = `${Math.round(d.o2)}%`;
    o.className = `o2 ${d.o2 > 50 ? 'ok' : d.o2 > 15 ? 'warn' : 'bad'}`;
    this.set('.heaterv', `${Math.round(d.heater * 100)}%`);
    this.bar('.heater', d.heater, d.heater < 0.25 ? 'bad' : d.heater < 0.6 ? 'warn' : 'ok');
  }
}

export class EvaHud extends Hud {
  constructor(root: HTMLElement) {
    super(root, `
      <div class="panel suit">
        <div class="row"><span class="k">SUIT PRESSURE</span><span class="pressure ok">Sealed</span></div>
        <div class="row"><span class="k">OXYGEN</span><span class="o2 ok"></span></div>
        <div class="row"><span class="k">TETHER</span><span class="tether"></span></div>
        <div class="row"><span class="k">TO THE HATCH</span><span class="dist"></span></div>
        <div class="row"><span class="k">DRIFT SPEED</span><span class="speed"></span></div>
        <div class="row"><span class="k">JETPACK FUEL</span><span class="fuelv"></span></div>
        <div class="bar fuel"><i></i></div>
      </div>`);
  }

  update(d: { pressure: 'Sealed' | 'LEAK'; o2: number; tethered: boolean; dist: number; speed: number; fuel: number }): void {
    const p = this.q('.pressure');
    p.textContent = d.pressure === 'Sealed' ? 'Sealed' : 'LEAKING';
    p.className = `pressure ${d.pressure === 'Sealed' ? 'ok' : 'bad'}`;
    const o = this.q('.o2');
    o.textContent = `${Math.round(d.o2)}%`;
    o.className = `o2 ${d.o2 > 50 ? 'ok' : d.o2 > 15 ? 'warn' : 'bad'}`;
    const t = this.q('.tether');
    t.textContent = d.tethered ? 'Clipped' : 'NOT CLIPPED';
    t.className = `tether ${d.tethered ? 'ok' : 'warn'}`;
    this.set('.dist', `${d.dist.toFixed(1)} m`);
    this.set('.speed', `${d.speed.toFixed(2)} m/s`);
    this.set('.fuelv', `${Math.round(d.fuel * 100)}%`);
    this.bar('.fuel', d.fuel, d.fuel < 0.25 ? 'bad' : 'ok');
  }
}
