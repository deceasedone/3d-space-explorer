/** Keyboard + mouse state. Game keys are ignored while a button or link has focus. */
export class Input {
  private down = new Set<string>();
  private pressed = new Set<string>();
  enabled = true;
  dragX = 0;
  dragY = 0;
  wheel = 0;
  private dragging = false;

  constructor(private canvas: HTMLCanvasElement) {
    addEventListener('keydown', (e) => {
      if (isFormTarget(e.target)) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => this.down.clear());
    canvas.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointerup', (e) => {
      this.dragging = false;
      canvas.releasePointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      this.dragX += e.movementX;
      this.dragY += e.movementY;
    });
    canvas.addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  }

  /** Held down this frame. */
  isDown(...codes: string[]): boolean {
    return this.enabled && codes.some((c) => this.down.has(c));
  }

  /** Went down since the last frame. */
  wasPressed(...codes: string[]): boolean {
    return this.enabled && codes.some((c) => this.pressed.has(c));
  }

  /** Returns and clears accumulated mouse-drag movement. */
  takeDrag(): { x: number; y: number } {
    const d = { x: this.dragX, y: this.dragY };
    this.dragX = 0; this.dragY = 0;
    return this.enabled ? d : { x: 0, y: 0 };
  }

  takeWheel(): number {
    const w = this.wheel;
    this.wheel = 0;
    return this.enabled ? w : 0;
  }

  endFrame(): void {
    this.pressed.clear();
  }

  get canvasElement(): HTMLCanvasElement {
    return this.canvas;
  }
}

function isFormTarget(t: EventTarget | null): boolean {
  return t instanceof HTMLElement && (t.tagName === 'BUTTON' || t.tagName === 'A' || t.tagName === 'INPUT');
}
