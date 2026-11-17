export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'diamond' | 'legendary';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine',
  slideToFreq?: number
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideToFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideToFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.04, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/**
 * Plays a distinct, zero-network Web Audio soundscape scaled to the achievement tier:
 * - bronze: gentle crisp 2-note chime
 * - silver: shimmering 3-note crystalline chord
 * - gold: radiant 4-note brass-like fanfare
 * - diamond: deep cosmic warp sweep + ethereal space-synth arpeggio
 * - legendary: grand supernova harmonic cascade
 */
export function playAchievementSound(tier: AchievementTier = 'bronze'): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (tier === 'bronze') {
      playTone(ctx, 587.33, 0.0, 0.22, 0.12, 'sine');       // D5
      playTone(ctx, 783.99, 0.11, 0.32, 0.14, 'triangle');  // G5
      return;
    }

    if (tier === 'silver') {
      const notes = [523.25, 659.25, 987.77]; // C5, E5, B5
      notes.forEach((f, i) => {
        playTone(ctx, f, i * 0.09, 0.42, 0.13, 'triangle');
        playTone(ctx, f * 2, i * 0.09 + 0.02, 0.3, 0.04, 'sine');
      });
      return;
    }

    if (tier === 'gold') {
      const fanfare = [
        { f: 523.25, t: 0.0, d: 0.22 },  // C5
        { f: 659.25, t: 0.1, d: 0.22 },  // E5
        { f: 783.99, t: 0.2, d: 0.24 },  // G5
        { f: 1046.5, t: 0.32, d: 0.72 }, // C6 sustain
      ];
      fanfare.forEach((n) => {
        playTone(ctx, n.f, n.t, n.d, 0.15, 'triangle');
        playTone(ctx, n.f * 1.5, n.t + 0.015, n.d * 0.85, 0.05, 'sine');
      });
      return;
    }

    if (tier === 'diamond') {
      // Cosmic warp-drive sub sweep
      playTone(ctx, 65.41, 0.0, 0.9, 0.18, 'sawtooth', 196.0);
      playTone(ctx, 130.81, 0.05, 1.1, 0.14, 'sine', 261.63);

      // Shimmering deep-space nebula pad (Dmaj9)
      const pad = [293.66, 440.0, 554.37, 659.25];
      pad.forEach((f) => playTone(ctx, f, 0.22, 1.65, 0.06, 'sine'));

      // Starlight cosmic arpeggio
      const stars = [587.33, 739.99, 880.0, 1108.73, 1318.51, 1760.0];
      stars.forEach((f, idx) => {
        playTone(ctx, f, 0.26 + idx * 0.11, 0.7, 0.11, 'sine');
        playTone(ctx, f * 2, 0.28 + idx * 0.11, 0.45, 0.04, 'triangle');
      });
      return;
    }

    // legendary: Cosmic Supernova Fanfare
    playTone(ctx, 55.0, 0.0, 1.0, 0.2, 'sawtooth', 220.0);
    const superPad = [261.63, 392.0, 523.25, 659.25, 783.99];
    superPad.forEach((f) => playTone(ctx, f, 0.2, 1.85, 0.07, 'triangle'));

    const cascade = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
    cascade.forEach((f, idx) => {
      playTone(ctx, f, 0.24 + idx * 0.1, 0.85, 0.12, 'sine');
      playTone(ctx, f * 1.5, 0.26 + idx * 0.1, 0.5, 0.045, 'triangle');
    });
  } catch (err) {
    console.debug('Web Audio achievement playback skipped:', err);
  }
}
