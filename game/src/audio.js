// Tiny WebAudio synth: card snaps, hits, shields and the win/loss flourishes.
// No audio files, nothing loads; the context starts on the first user gesture.
let ctx = null;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.05); },
  play(suit) {
    const base = { ember: 220, tide: 330, thorn: 262, star: 523 }[suit] || 330;
    tone(base, 0.16, 'triangle', 0.09, base * 1.5);
    tone(base * 2, 0.1, 'sine', 0.04, null, 0.04);
  },
  hit(big) { tone(big ? 140 : 190, 0.2, 'sawtooth', 0.07, 70); },
  shield() { tone(440, 0.18, 'sine', 0.06, 660); },
  heal() { tone(523, 0.16, 'sine', 0.05); tone(784, 0.2, 'sine', 0.05, null, 0.09); },
  draw() { tone(880, 0.06, 'triangle', 0.035, 1180); },
  endTurn() { tone(392, 0.12, 'triangle', 0.05, 294); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.08, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.08, null, i * 0.16)); },
};
