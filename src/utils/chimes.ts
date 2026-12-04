let audioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  try {
    if (!audioCtx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
  } catch {
    return null;
  }
  return audioCtx;
}

/**
 * Warm wooden marimba note (fundamental + soft harmonic overtone)
 */
function playMarimbaNote(
  enabled: boolean,
  freq: number,
  dur = 0.16,
  vol = 0.11,
  delay = 0
): void {
  if (!enabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

    overGain.gain.setValueAtTime(0.001, start);
    overGain.gain.linearRampToValueAtTime(vol * 0.22, start + 0.006);
    overGain.gain.exponentialRampToValueAtTime(0.001, start + dur * 0.45);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    overtone.start(start);
    osc.stop(start + dur + 0.02);
    overtone.stop(start + dur + 0.02);
  } catch {
    // ignore Web Audio errors
  }
}

export function playTapChime(enabled: boolean): void {
  playMarimbaNote(enabled, 660, 0.08, 0.09, 0);
}

export function playPageTurnSound(enabled: boolean): void {
  playMarimbaNote(enabled, 440, 0.07, 0.06, 0);
  playMarimbaNote(enabled, 554.37, 0.09, 0.06, 0.045);
}

export function playCorrectChime(enabled: boolean): void {
  playMarimbaNote(enabled, 523.25, 0.14, 0.12, 0);
  playMarimbaNote(enabled, 659.25, 0.14, 0.12, 0.08);
  playMarimbaNote(enabled, 783.99, 0.24, 0.14, 0.16);
}

export function playWinChime(enabled: boolean): void {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, i) => playMarimbaNote(enabled, n, 0.26, 0.13, i * 0.085));
}

/**
 * Playful, gentle wooden "boing / try again" tone instead of a harsh buzzer
 */
export function playWrongChime(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.18);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  } catch {
    // ignore
  }
}
