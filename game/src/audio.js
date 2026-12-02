// Every sound in COMETTAIL is synthesized live with WebAudio: no audio files,
// no network, just oscillators and filtered noise shaped into arcade blips.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.nextNoteAt = 0;
  }

  /** Browsers only allow audio after a gesture: call from the first key/click. */
  ensure() {
    if (this.ctx !== null) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master !== null) this.master.gain.value = muted ? 0 : 0.5;
  }

  /** One oscillator note with an exponential decay envelope. */
  tone(freq, duration, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
    if (this.ctx === null || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + duration);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(amp);
    amp.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  /** A burst of filtered noise: impacts, explosions, static. */
  noise(duration, gain = 0.25, filterFreq = 1200, delay = 0) {
    if (this.ctx === null || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    source.connect(filter);
    filter.connect(amp);
    amp.connect(this.master);
    source.start(t0);
  }

  /** Eating stardust: the pitch climbs with the combo, so a hot streak sings higher. */
  eat(combo) {
    const base = 520 * Math.pow(1.059463, Math.min(combo, 24));
    this.tone(base, 0.09, 'sine', 0.18);
    this.tone(base * 2, 0.07, 'triangle', 0.08);
  }

  gold() {
    this.tone(660, 0.1, 'sine', 0.16);
    this.tone(990, 0.16, 'sine', 0.14, null, 0.07);
  }

  nova() {
    this.tone(523, 0.12, 'triangle', 0.2);
    this.tone(784, 0.14, 'triangle', 0.18, null, 0.08);
    this.tone(1047, 0.22, 'sine', 0.16, null, 0.16);
  }

  smash() {
    this.noise(0.16, 0.22, 900);
    this.tone(180, 0.14, 'square', 0.12, 60);
  }

  graze() {
    this.tone(1400, 0.05, 'sine', 0.07);
  }

  bite() {
    this.tone(300, 0.2, 'sawtooth', 0.16, 90);
    this.noise(0.12, 0.14, 700);
  }

  hit() {
    this.noise(0.35, 0.3, 600);
    this.tone(220, 0.4, 'sawtooth', 0.2, 55);
  }

  wave() {
    const notes = [392, 523, 659, 784];
    notes.forEach((freq, i) => this.tone(freq, 0.16, 'triangle', 0.16, null, i * 0.09));
  }

  over() {
    const notes = [392, 330, 262, 196];
    notes.forEach((freq, i) => this.tone(freq, 0.32, 'triangle', 0.18, null, i * 0.22));
  }

  start() {
    this.tone(262, 0.1, 'triangle', 0.16);
    this.tone(392, 0.12, 'triangle', 0.16, null, 0.08);
    this.tone(523, 0.2, 'triangle', 0.16, null, 0.16);
  }

  /** A quiet bass pulse under the game: A minor, one note every half beat. */
  startMusic() {
    if (this.ctx === null || this.musicTimer !== null) return;
    const bass = [55, 0, 55, 65.41, 55, 0, 49, 58.27];
    this.musicStep = 0;
    this.nextNoteAt = this.ctx.currentTime + 0.1;
    this.musicTimer = setInterval(() => {
      if (this.ctx === null || this.muted) return;
      while (this.nextNoteAt < this.ctx.currentTime + 0.25) {
        const freq = bass[this.musicStep % bass.length];
        this.musicStep += 1;
        const when = this.nextNoteAt;
        this.nextNoteAt += 0.24;
        if (freq === 0) continue;
        const osc = this.ctx.createOscillator();
        const amp = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        amp.gain.setValueAtTime(0.0001, when);
        amp.gain.linearRampToValueAtTime(0.09, when + 0.02);
        amp.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
        osc.connect(amp);
        amp.connect(this.master);
        osc.start(when);
        osc.stop(when + 0.24);
      }
    }, 100);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
