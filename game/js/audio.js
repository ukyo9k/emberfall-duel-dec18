// audio.js — generated WebAudio sound effects, no audio files.
// A tiny synth: each effect is a few oscillators with an envelope.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; return muted; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { type = 'sine', dur = 0.16, gain = 0.12, slideTo = null, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.18, gain = 0.1, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  deal()    { noiseBurst({ dur: 0.09, gain: 0.05 }); },
  play()    { tone(392, { type: 'triangle', dur: 0.14 }); tone(587, { type: 'triangle', dur: 0.18, delay: 0.07 }); },
  summon()  { tone(262, { type: 'triangle', dur: 0.2 }); tone(392, { type: 'triangle', dur: 0.2, delay: 0.08 }); tone(523, { type: 'triangle', dur: 0.26, delay: 0.16 }); },
  spell()   { tone(880, { type: 'sine', dur: 0.3, slideTo: 330 }); noiseBurst({ dur: 0.22, gain: 0.06 }); },
  attack()  { noiseBurst({ dur: 0.16, gain: 0.14 }); tone(150, { type: 'square', dur: 0.14, slideTo: 70, gain: 0.07 }); },
  hurt()    { tone(220, { type: 'sawtooth', dur: 0.18, slideTo: 110, gain: 0.08 }); },
  heal()    { [523, 659, 784].forEach((f, i) => tone(f, { type: 'sine', dur: 0.22, delay: i * 0.09, gain: 0.09 })); },
  shield()  { tone(330, { type: 'triangle', dur: 0.24 }); tone(495, { type: 'triangle', dur: 0.24, delay: 0.06, gain: 0.08 }); },
  death()   { tone(330, { type: 'sawtooth', dur: 0.4, slideTo: 55, gain: 0.09 }); noiseBurst({ dur: 0.3, gain: 0.08 }); },
  resonance() { [659, 880, 1318].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.3, delay: i * 0.08, gain: 0.1 })); },
  turn()    { tone(440, { type: 'triangle', dur: 0.16 }); tone(660, { type: 'triangle', dur: 0.2, delay: 0.1 }); },
  denied()  { tone(160, { type: 'square', dur: 0.16, gain: 0.06 }); },
  win()     { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.42, delay: i * 0.14, gain: 0.13 })); },
  loss()    { [392, 330, 262, 196].forEach((f, i) => tone(f, { type: 'sine', dur: 0.5, delay: i * 0.2, gain: 0.12 })); },
};
