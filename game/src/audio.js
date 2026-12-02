// NOVA SALVAGE — sound. Every effect is synthesized with the Web Audio API;
// the game ships no audio files and makes no network request. The engine is
// created lazily on the first user gesture, because browsers block audio
// before one, and stays silent until then.
export class SoundEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  /** Call from a key or pointer gesture. Safe to call repeatedly. */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.context.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  now() {
    return this.context ? this.context.currentTime : 0;
  }

  /** One oscillator blip that slides from `fromHz` to `toHz`. */
  blip({ fromHz, toHz, seconds, type = 'square', volume = 0.2, when = 0 }) {
    if (!this.context || this.muted) return;
    const t0 = this.now() + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fromHz, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  /** Filtered noise burst: the crunch of a rock breaking apart. */
  noiseBurst({ seconds, volume = 0.3, cutoff = 1200 }) {
    if (!this.context || this.muted) return;
    const t0 = this.now();
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t0);
  }

  laser() {
    this.blip({ fromHz: 880, toHz: 220, seconds: 0.09, type: 'square', volume: 0.12 });
  }

  rockBreak(big) {
    this.noiseBurst({ seconds: big ? 0.35 : 0.2, volume: big ? 0.32 : 0.2, cutoff: big ? 900 : 1600 });
    this.blip({ fromHz: 160, toHz: 40, seconds: 0.25, type: 'sine', volume: 0.25 });
  }

  pickup(combo) {
    // The chime climbs with the combo chain: a higher chain sounds brighter.
    const base = 520 * Math.pow(1.122, Math.min(combo, 5));
    this.blip({ fromHz: base, toHz: base * 1.5, seconds: 0.12, type: 'sine', volume: 0.22 });
    this.blip({ fromHz: base * 2, toHz: base * 2, seconds: 0.1, type: 'triangle', volume: 0.12, when: 0.06 });
  }

  shipHit() {
    this.noiseBurst({ seconds: 0.5, volume: 0.4, cutoff: 700 });
    this.blip({ fromHz: 220, toHz: 30, seconds: 0.5, type: 'sawtooth', volume: 0.25 });
  }

  waveClear() {
    [523, 659, 784].forEach((hz, i) =>
      this.blip({ fromHz: hz, toHz: hz, seconds: 0.14, type: 'triangle', volume: 0.18, when: i * 0.09 }),
    );
  }

  gameOver() {
    [392, 330, 262, 196].forEach((hz, i) =>
      this.blip({ fromHz: hz, toHz: hz * 0.94, seconds: 0.3, type: 'triangle', volume: 0.18, when: i * 0.16 }),
    );
  }

  // A quiet two-note bass pulse that keeps time under play; started and
  // stopped by the screens, never by the page loading.
  startMusic() {
    if (!this.context || this.musicTimer) return;
    const bass = [55, 55, 65.41, 49];
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const hz = bass[this.musicStep % bass.length];
      this.musicStep += 1;
      this.blip({ fromHz: hz, toHz: hz, seconds: 0.5, type: 'sine', volume: 0.1 });
      this.blip({ fromHz: hz * 2, toHz: hz * 2, seconds: 0.22, type: 'triangle', volume: 0.04, when: 0.25 });
    }, 500);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
