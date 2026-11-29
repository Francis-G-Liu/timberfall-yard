// Sound layer for Timberfall Yard: tiny WebAudio blips, no audio files at all.
// A short thock when something lands hard, a pop when a part is spawned, a soft
// knock while a plank is dragged. Everything is throttled so chaos stays musical.

export function makeSoundBoard() {
  return {
    ctx: null,
    enabled: true,
    lastThock: 0,
    lastPop: 0,
  };
}

function ensureContext(board) {
  if (!board.enabled) return null;
  if (!board.ctx) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      board.ctx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (board.ctx.state === 'suspended') board.ctx.resume().catch(() => {});
  return board.ctx;
}

/** One short oscillator blip: frequency slides down, gain fades fast. */
function blip(board, freqFrom, freqTo, seconds, gainValue, wave = 'triangle') {
  const ctx = ensureContext(board);
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(freqFrom, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), now + seconds);
  gain.gain.setValueAtTime(gainValue, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

/** Hard landing: at most one thock every 70 ms, pitch by impact speed. */
export function playThock(board, speed) {
  const now = performance.now();
  if (now - board.lastThock < 70) return;
  board.lastThock = now;
  const depth = Math.min(1, speed / 14);
  blip(board, 170 + depth * 60, 55, 0.09, 0.05 + depth * 0.1, 'sine');
}

/** Spawn pop: at most one every 60 ms. */
export function playPop(board, high = false) {
  const now = performance.now();
  if (now - board.lastPop < 60) return;
  board.lastPop = now;
  blip(board, high ? 660 : 420, high ? 880 : 620, 0.08, 0.06, 'triangle');
}

/** Plank placed: a wooden knock, two quick blips. */
export function playKnock(board) {
  blip(board, 240, 120, 0.07, 0.08, 'square');
  window.setTimeout(() => blip(board, 190, 90, 0.06, 0.05, 'square'), 55);
}

/** Tower goal reached: a tiny rising arpeggio. */
export function playFanfare(board) {
  [523, 659, 784].forEach((freq, i) => {
    window.setTimeout(() => blip(board, freq, freq * 1.01, 0.16, 0.07, 'triangle'), i * 110);
  });
}
