/**
 * All sound is synthesized with Web Audio: no audio files.
 * Nothing is created until unlock() runs from a user gesture (browser autoplay rules).
 */
type Loop = { gain: GainNode; filter: BiquadFilterNode };

export class Sfx {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private muffler!: BiquadFilterNode;
  private noiseBuf!: AudioBuffer;
  private loops = new Map<string, Loop>();
  private timers = new Map<string, number>();
  muted = false;

  unlock(): void {
    if (this.ctx) { void this.ctx.resume(); return; }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.muffler = this.ctx.createBiquadFilter();
    this.muffler.type = 'lowpass';
    this.muffler.frequency.value = 18000;
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    const comp = this.ctx.createDynamicsCompressor();
    this.muffler.connect(this.master).connect(comp).connect(this.ctx.destination);
    this.noiseBuf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }

  /** 0 = clear, 1 = heavily muffled (helmet off, blackout). */
  muffle(amount: number): void {
    if (!this.ctx) return;
    this.muffler.frequency.setTargetAtTime(18000 * Math.pow(1 - Math.min(Math.max(amount, 0), 0.98), 3) + 120, this.ctx.currentTime, 0.2);
  }

  private loop(name: string, type: BiquadFilterType, freq: number, q = 1): Loop | null {
    if (!this.ctx) return null;
    let l = this.loops.get(name);
    if (!l) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      src.connect(filter).connect(gain).connect(this.muffler);
      src.start();
      l = { gain, filter };
      this.loops.set(name, l);
    }
    return l;
  }

  private level(name: string, type: BiquadFilterType, freq: number, level: number, q = 1): void {
    const l = this.loop(name, type, freq, q);
    if (!l || !this.ctx) return;
    l.gain.gain.setTargetAtTime(Math.max(0, level), this.ctx.currentTime, 0.08);
  }

  /** Thin, hissy wind. `pitch` shifts the band (thin air = higher). */
  wind(level: number, pitch = 900): void {
    this.level('wind', 'bandpass', pitch, level * 0.35, 0.7);
    const l = this.loops.get('wind');
    if (l && this.ctx) l.filter.frequency.setTargetAtTime(pitch * (0.8 + Math.random() * 0.4), this.ctx.currentTime, 0.5);
  }
  rumble(level: number): void { this.level('rumble', 'lowpass', 140, level * 0.9); }
  rocket(level: number): void { this.level('rocket', 'lowpass', 600, level * 0.7); }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, endFreq?: number, delay = 0): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.muffler);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  private noiseHit(dur: number, freq: number, vol: number, delay = 0): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.muffler);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  private repeat(name: string, on: boolean, everyMs: number, fn: () => void): void {
    const existing = this.timers.get(name);
    if (!on) {
      if (existing) { clearInterval(existing); this.timers.delete(name); }
      return;
    }
    if (existing || !this.ctx) return;
    fn();
    this.timers.set(name, window.setInterval(fn, everyMs));
  }

  alarm(on: boolean): void {
    this.repeat('alarm', on, 700, () => { this.tone(880, 0.18, 'square', 0.12); this.tone(660, 0.18, 'square', 0.1, undefined, 0.22); });
  }
  heartbeat(on: boolean, bpm = 90): void {
    this.repeat('heart', on, 60000 / bpm, () => { this.tone(60, 0.15, 'sine', 0.8, 40); this.tone(55, 0.15, 'sine', 0.6, 38, 0.18); });
  }
  breath(on: boolean): void {
    this.repeat('breath', on, 3600, () => { this.noiseHit(1.2, 1400, 0.08); this.noiseHit(1.5, 900, 0.06, 1.6); });
  }
  thud(): void { this.tone(90, 0.6, 'sine', 1, 28); this.noiseHit(0.5, 200, 0.6); }
  chime(): void { this.tone(784, 0.5, 'sine', 0.2); this.tone(1175, 0.7, 'sine', 0.16, undefined, 0.12); }
  click(): void { this.tone(1200, 0.05, 'triangle', 0.08); }
  whoosh(): void { this.noiseHit(1.2, 500, 0.25); }

  stopAll(): void {
    for (const name of [...this.timers.keys()]) this.repeat(name, false, 0, () => {});
    if (!this.ctx) return;
    for (const l of this.loops.values()) l.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    this.muffle(0);
  }
}
