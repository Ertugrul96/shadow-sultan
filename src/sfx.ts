/** All sound is synthesised, so there are no audio files. */
export class Sfx {
  private ctx?: AudioContext;
  muted = false;

  /** Browsers only allow audio after a gesture. */
  unlock(): void {
    try { this.ctx ??= new AudioContext(); void this.ctx.resume(); } catch { /* The game works without sound. */ }
  }
  suspend(paused: boolean): void { void (paused ? this.ctx?.suspend() : this.ctx?.resume()); }

  private tone(from: number, to: number, ms: number, type: OscillatorType = 'sine', gain = 0.12, wait = 0): void {
    if (!this.ctx || this.muted) return;
    const at = this.ctx.currentTime + wait / 1000, end = at + ms / 1000;
    const osc = this.ctx.createOscillator(), amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, end);
    amp.gain.setValueAtTime(gain, at);
    amp.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(at);
    osc.stop(end);
  }
  private noise(ms: number, gain: number, from: number, to: number, wait = 0): void {
    if (!this.ctx || this.muted) return;
    const { ctx } = this, at = ctx.currentTime + wait / 1000, end = at + ms / 1000;
    const buffer = ctx.createBuffer(1, Math.ceil((ctx.sampleRate * ms) / 1000), ctx.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), amp = ctx.createGain();
    source.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, end);
    amp.gain.setValueAtTime(gain, at);
    amp.gain.exponentialRampToValueAtTime(0.0001, end);
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start(at);
  }

  step(): void { this.tone(900 + Math.random() * 200, 500, 35, 'triangle', 0.035); }
  land(): void { this.tone(190, 80, 90, 'sine', 0.18); }
  gulp(): void { this.tone(420, 80, 240, 'sine', 0.24); this.tone(180, 260, 90, 'sine', 0.12, 240); }
  spit(): void { this.noise(140, 0.3, 5000, 900); this.tone(180, 950, 130, 'square', 0.06); }
  bark(): void { this.tone(330, 120, 110, 'sawtooth', 0.09); this.tone(300, 110, 130, 'sawtooth', 0.09, 160); }
  flap(): void { this.noise(170, 0.16, 700, 2600); this.tone(260, 560, 120, 'triangle', 0.07); }
  boing(): void { this.tone(150, 640, 260, 'triangle', 0.2); this.tone(300, 900, 240, 'sine', 0.08, 40); }
  snap(): void { this.noise(70, 0.4, 6000, 900); this.tone(240, 70, 90, 'square', 0.1); }
  fire(): void { this.noise(520, 0.32, 500, 2600); }
  key(): void { [1319, 1568, 2093].forEach((f, i) => this.tone(f, f, 160, 'triangle', 0.1, i * 70)); }
  charm(): void { this.tone(520, 400, 170, 'sine', 0.07); this.tone(480, 1500, 420, 'sine', 0.08, 190); this.noise(420, 0.08, 900, 5200, 190); }
  locked(): void { [0, 90].forEach((w) => this.tone(140, 90, 70, 'square', 0.09, w)); }
  fall(): void { this.tone(1100, 180, 620, 'sine', 0.12); }
  thud(): void { this.tone(120, 45, 200, 'sine', 0.35); this.noise(120, 0.25, 900, 120); }
  door(): void { this.tone(210, 330, 220, 'sawtooth', 0.03); }
  candle(on: boolean): void { this.noise(on ? 260 : 180, 0.16, on ? 900 : 3000, on ? 3600 : 300); }
  curtain(): void { this.noise(620, 0.12, 700, 2400); }
  hooray(): void { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 260, 'triangle', 0.11, i * 80)); }
  /** Two hundred hands. */
  applause(): void { for (let i = 0; i < 60; i++) this.noise(34, 0.04 + Math.random() * 0.05, 3200, 1400, i * 26 + Math.random() * 40); }
  talk(high: boolean): void { for (let i = 0; i < 4; i++) { const f = (high ? 330 : 165) * (1 + Math.random() * 0.35); this.tone(f, f * (Math.random() < 0.5 ? 0.85 : 1.15), 70, 'sawtooth', 0.028, i * 85); } }
  /** What the toys say when somebody taps them. */
  poke(kind = ''): void {
    if (kind === 'cat') { this.tone(520, 880, 160, 'sawtooth', 0.05); this.tone(880, 430, 260, 'sawtooth', 0.05, 160); }
    else if (kind === 'gull') for (const w of [0, 150, 300]) this.tone(1250, 760, 130, 'square', 0.035, w);
    else if (kind === 'ferry') { this.tone(110, 108, 620, 'sawtooth', 0.09); this.tone(165, 163, 620, 'square', 0.04); }
    else if (kind === 'tram') for (const w of [0, 190]) { this.tone(1760, 1750, 260, 'triangle', 0.12, w); this.tone(2640, 2630, 200, 'sine', 0.05, w); }
    else if (kind === 'plane') this.tone(240, 900, 520, 'sawtooth', 0.045);
    else if (kind === 'whale') { this.tone(300, 170, 380, 'sine', 0.16); this.tone(230, 420, 300, 'sine', 0.1, 260); }
    else this.tone(420, 260, 120, 'triangle', 0.14);
  }
  laugh(): void { for (let i = 0; i < 6; i++) this.tone(300 - i * 16, 210 - i * 10, 80, 'sawtooth', 0.045, i * 105); }
}
