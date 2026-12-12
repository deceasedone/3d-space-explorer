/**
 * Screen effects that tell the player what is happening to their body, without showing injury:
 * tunnel vision, white-out, black-out, frost on the visor, alarm red, entry heat glow, blur.
 */
export interface FxState {
  tunnel: number;
  white: number;
  black: number;
  frost: number;
  red: number;
  heat: number;
  blur: number;   // px
  desat: number;  // 0..1
}

const ZERO: FxState = { tunnel: 0, white: 0, black: 0, frost: 0, red: 0, heat: 0, blur: 0, desat: 0 };

export class Effects {
  private el: HTMLElement;
  state: FxState = { ...ZERO };

  constructor(root: HTMLElement, private canvas: HTMLCanvasElement) {
    this.el = document.createElement('div');
    this.el.className = 'fx';
    this.el.setAttribute('aria-hidden', 'true');
    this.el.innerHTML = '<div class="fx-heat"></div><div class="fx-red"></div><div class="fx-frost"></div><div class="fx-tunnel"></div><div class="fx-white"></div><div class="fx-black"></div>';
    (this.el.querySelector('.fx-frost') as HTMLElement).style.backgroundImage = `url(${frostTexture()})`;
    root.prepend(this.el);
    this.apply();
  }

  set(p: Partial<FxState>): void {
    Object.assign(this.state, p);
    this.apply();
  }

  reset(): void {
    this.state = { ...ZERO };
    this.apply();
  }

  /** Animate black to a value over ms (used for stage transitions). */
  fadeBlack(to: number, ms: number): Promise<void> {
    const from = this.state.black;
    const start = performance.now();
    return new Promise((resolve) => {
      let done = false;
      const finish = () => { if (done) return; done = true; this.set({ black: to }); resolve(); };
      const tick = () => {
        if (done) return;
        const k = Math.min(1, (performance.now() - start) / ms);
        this.set({ black: from + (to - from) * k });
        if (k < 1) requestAnimationFrame(tick); else finish();
      };
      tick();
      // Background tabs throttle animation frames; make sure the fade still completes.
      setTimeout(finish, ms + 60);
    });
  }

  private apply(): void {
    const s = this.state;
    const st = this.el.style;
    st.setProperty('--tunnel', String(s.tunnel));
    st.setProperty('--white', String(s.white));
    st.setProperty('--black', String(s.black));
    st.setProperty('--frost', String(s.frost));
    st.setProperty('--red', String(s.red));
    st.setProperty('--heat', String(s.heat));
    const f: string[] = [];
    if (s.blur > 0.01) f.push(`blur(${s.blur.toFixed(2)}px)`);
    if (s.desat > 0.01) f.push(`saturate(${(1 - s.desat).toFixed(2)})`);
    this.canvas.style.filter = f.join(' ');
  }
}

/** Ice crystals growing in from the edges of the visor. */
function frostTexture(): string {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.strokeStyle = 'rgba(235,245,255,0.55)';
  g.lineCap = 'round';
  const branch = (x: number, y: number, ang: number, len: number, depth: number) => {
    if (depth <= 0 || len < 3) return;
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    g.lineWidth = Math.max(0.5, depth * 0.45);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    branch(x2, y2, ang + (Math.random() - 0.5) * 0.4, len * 0.82, depth - 1);
    if (Math.random() < 0.7) branch(x2, y2, ang + 1.0 + Math.random() * 0.3, len * 0.5, depth - 2);
    if (Math.random() < 0.7) branch(x2, y2, ang - 1.0 - Math.random() * 0.3, len * 0.5, depth - 2);
  };
  for (let i = 0; i < 70; i++) {
    const side = i % 4;
    const p = Math.random() * 512;
    const [x, y, a] = side === 0 ? [p, 0, Math.PI / 2] : side === 1 ? [512, p, Math.PI] : side === 2 ? [p, 512, -Math.PI / 2] : [0, p, 0];
    branch(x, y, a + (Math.random() - 0.5) * 0.9, 26 + Math.random() * 30, 6);
  }
  return c.toDataURL();
}
