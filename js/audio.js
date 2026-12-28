let audioCtx = null;
let soundEnabled = true;

export function setSoundEnabled(enabled) {
  soundEnabled = Boolean(enabled);
}

export function isSoundEnabled() {
  return soundEnabled;
}

function getCtx() {
  if (!soundEnabled) return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration, type = 'sine', startTimeOffset = 0, gainVal = 0.14) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + startTimeOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playTap() {
  playTone(520, 0.06, 'triangle', 0, 0.08);
}

export function playCorrect(combo = 1) {
  const pitchBoost = Math.min(combo, 8) * 28;
  playTone(523.25 + pitchBoost, 0.12, 'triangle', 0, 0.15);
  playTone(659.25 + pitchBoost, 0.18, 'triangle', 0.09, 0.16);
}

export function playWrong() {
  playTone(300, 0.14, 'sine', 0, 0.12);
  playTone(250, 0.2, 'sine', 0.1, 0.11);
}

export function playUnlock() {
  playTone(587.33, 0.1, 'triangle', 0, 0.14);
  playTone(783.99, 0.12, 'triangle', 0.09, 0.14);
  playTone(1046.5, 0.25, 'triangle', 0.18, 0.16);
}

export function playFanfare() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playTone(n, idx === notes.length - 1 ? 0.38 : 0.13, 'triangle', idx * 0.1, 0.16);
  });
}

export function playFireworksFanfare() {
  // Triumphant multi-sparkle arpeggio + soft firework pops
  const melody = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
  melody.forEach((n, idx) => {
    playTone(n, idx === melody.length - 1 ? 0.45 : 0.12, 'triangle', idx * 0.085, 0.15);
  });
  // Sparkle bursts staggered across the show
  [0.35, 0.85, 1.35, 1.9].forEach((offset, i) => {
    playTone(880 + i * 110, 0.09, 'sine', offset, 0.09);
    playTone(1320 + i * 140, 0.14, 'triangle', offset + 0.05, 0.11);
  });
}
