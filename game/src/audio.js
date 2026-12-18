// Synthesized sound: no audio files, just WebAudio oscillators shaped
// into card snaps, thuds, chimes and a small victory arpeggio.

let context = null;
let muted = false;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, start, length, type = 'sine', gain = 0.12, slideTo = null) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const t0 = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + length);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + length + 0.02);
}

function noiseBurst(start, length, gain = 0.08) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const frames = Math.floor(ctx.sampleRate * length);
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(ctx.currentTime + start);
}

export const sounds = {
  select() { tone(660, 0, 0.08, 'triangle', 0.06); },
  play() { noiseBurst(0, 0.12, 0.1); tone(320, 0, 0.16, 'triangle', 0.1, 520); },
  spell() { tone(880, 0, 0.25, 'sine', 0.09, 1320); tone(1320, 0.08, 0.2, 'sine', 0.05); },
  hit() { noiseBurst(0, 0.16, 0.14); tone(140, 0, 0.2, 'sawtooth', 0.08, 70); },
  heroHit() { tone(110, 0, 0.35, 'sawtooth', 0.12, 55); noiseBurst(0.02, 0.2, 0.1); },
  heal() { tone(523, 0, 0.2, 'sine', 0.08); tone(784, 0.1, 0.25, 'sine', 0.08); },
  death() { tone(420, 0, 0.3, 'triangle', 0.09, 90); },
  resonance() { tone(784, 0, 0.15, 'triangle', 0.09); tone(1046, 0.09, 0.2, 'triangle', 0.09); },
  turn() { tone(440, 0, 0.12, 'triangle', 0.07); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.14, 0.4, 'triangle', 0.11)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.18, 0.45, 'triangle', 0.1)); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
