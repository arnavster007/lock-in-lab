/**
 * Zero-asset Web Audio API synthesizer for micro-SFX and subtle ambient focus tone.
 */

let ctx = null;
let ambientNodes = null;

function ensureCtx() {
  if (typeof window === "undefined") return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) ctx = new AudioCtx();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur = 0.12, type = "triangle", vol = 0.07, delay = 0) {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function playSfx(kind, enabled = true) {
  if (!enabled) return;
  try {
    if (kind === "correct") {
      tone(587.33, 0.09, "triangle", 0.07, 0);
      tone(880, 0.14, "triangle", 0.075, 0.07);
    } else if (kind === "wrong") {
      tone(220, 0.14, "sine", 0.065, 0);
      tone(165, 0.18, "sine", 0.06, 0.09);
    } else if (kind === "flipGreen") {
      tone(523.25, 0.08, "triangle", 0.075, 0);
      tone(783.99, 0.09, "triangle", 0.075, 0.06);
      tone(1046.5, 0.18, "triangle", 0.085, 0.12);
    } else if (kind === "streak5x") {
      tone(523.25, 0.07, "square", 0.05, 0);
      tone(659.25, 0.07, "square", 0.05, 0.06);
      tone(783.99, 0.07, "square", 0.05, 0.12);
      tone(1046.5, 0.08, "square", 0.055, 0.18);
      tone(1318.5, 0.22, "triangle", 0.08, 0.24);
    } else if (kind === "bossHit") {
      tone(330, 0.08, "sawtooth", 0.06, 0);
      tone(660, 0.15, "triangle", 0.08, 0.06);
    } else if (kind === "bomb") {
      tone(140, 0.15, "sawtooth", 0.085, 0);
      tone(85, 0.24, "sawtooth", 0.08, 0.08);
      tone(52, 0.3, "triangle", 0.085, 0.16);
    } else if (kind === "tick") {
      tone(780, 0.035, "sine", 0.035, 0);
    }
  } catch {
    // ignore audio block
  }
}

export function stopAmbientFocus() {
  if (!ambientNodes) return;
  try {
    ambientNodes.forEach((n) => {
      try {
        if (typeof n.stop === "function") n.stop();
        if (typeof n.disconnect === "function") n.disconnect();
      } catch {
        // ignore
      }
    });
  } finally {
    ambientNodes = null;
  }
}

export function setAmbientFocus(enabled) {
  stopAmbientFocus();
  if (!enabled) return;
  const c = ensureCtx();
  if (!c) return;
  try {
    const master = c.createGain();
    master.gain.setValueAtTime(0.016, c.currentTime);
    const lpf = c.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.setValueAtTime(380, c.currentTime);
    master.connect(lpf);
    lpf.connect(c.destination);

    // Warm calming Am7 focus pad
    const freqs = [196, 246.94, 293.66, 392];
    const oscs = freqs.map((f) => {
      const o = c.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(f, c.currentTime);
      o.connect(master);
      o.start();
      return o;
    });
    ambientNodes = [...oscs, master, lpf];
  } catch {
    stopAmbientFocus();
  }
}

