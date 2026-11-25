import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";

/**
 * Single-Audio-Owner Web Audio synthesizer for Memory Sync.
 * Acoustic family: Porcelain-Silk & Crystal Celesta tuned to C Pentatonic Major
 * (C5, D5, E5, G5, A5, C6) with voice-stealing tail protection.
 */

const C_PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5] as const;

let sharedCtx: AudioContext | null = null;
let noiseBufferCache: AudioBuffer | null = null;
const activeSustainedGains = new Set<GainNode>();

function getMemoryAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx || sharedCtx.state === "closed") {
    sharedCtx = new AudioCtx();
    noiseBufferCache = null;
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function getSilkNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBufferCache && noiseBufferCache.sampleRate === ctx.sampleRate) {
    return noiseBufferCache;
  }
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.12));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    channel[i] = (Math.random() * 2 - 1) * 0.5;
  }
  noiseBufferCache = buffer;
  return buffer;
}

function registerSustainedVoice(gain: GainNode, durationSec: number): void {
  activeSustainedGains.add(gain);
  if (typeof window !== "undefined") {
    window.setTimeout(() => {
      activeSustainedGains.delete(gain);
    }, Math.ceil((durationSec + 0.05) * 1000));
  }
}

export function stopSustainedMemoryVoices(fadeSec = 0.045): void {
  if (!sharedCtx || activeSustainedGains.size === 0) return;
  const now = sharedCtx.currentTime;
  for (const gain of activeSustainedGains) {
    try {
      gain.gain.cancelScheduledValues(now);
      const currentVal = Math.max(gain.gain.value, 0.0002);
      gain.gain.setValueAtTime(currentVal, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
    } catch {
      // Ignore disposed nodes
    }
  }
  activeSustainedGains.clear();
}

function scheduleCelestaNote(
  ctx: AudioContext,
  freqHz: number,
  startAt: number,
  durationSec: number,
  peakGain: number
): void {
  const voiceGain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2400, startAt);
  filter.Q.setValueAtTime(0.8, startAt);

  const fundamental = ctx.createOscillator();
  fundamental.type = "sine";
  fundamental.frequency.setValueAtTime(freqHz, startAt);

  const shimmer = ctx.createOscillator();
  shimmer.type = "triangle";
  shimmer.frequency.setValueAtTime(freqHz * 2, startAt);

  const shimmerGain = ctx.createGain();
  shimmerGain.gain.setValueAtTime(0.18, startAt);
  shimmerGain.gain.exponentialRampToValueAtTime(0.001, startAt + durationSec * 0.65);

  voiceGain.gain.setValueAtTime(0.0001, startAt);
  voiceGain.gain.linearRampToValueAtTime(peakGain, startAt + 0.007);
  voiceGain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

  fundamental.connect(filter);
  shimmer.connect(shimmerGain);
  shimmerGain.connect(filter);
  filter.connect(voiceGain);
  voiceGain.connect(ctx.destination);

  registerSustainedVoice(voiceGain, durationSec);

  fundamental.start(startAt);
  shimmer.start(startAt);
  fundamental.stop(startAt + durationSec + 0.02);
  shimmer.stop(startAt + durationSec + 0.02);
}

/** 45ms ultra-soft filtered silk-air sweep for card flip */
export function playCardFlip(soundEnabled: boolean): void {
  if (!soundEnabled) return;
  const ctx = getMemoryAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const noise = ctx.createBufferSource();
  noise.buffer = getSilkNoiseBuffer(ctx);

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = "bandpass";
  bandpass.frequency.setValueAtTime(1450, now);
  bandpass.frequency.exponentialRampToValueAtTime(2200, now + 0.045);
  bandpass.Q.setValueAtTime(1.4, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.065, now + 0.009);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

  noise.connect(bandpass);
  bandpass.connect(gain);
  gain.connect(ctx.destination);

  noise.start(now);
  noise.stop(now + 0.055);
}

/** Crystal Celesta chime ascending C Pentatonic Major with streak (1x -> 2x -> 3x -> 4x+) */
export function playPairMatch(streak: number, soundEnabled: boolean): void {
  if (!soundEnabled) return;
  const ctx = getMemoryAudioContext();
  if (!ctx) return;

  stopSustainedMemoryVoices(0.035);
  const now = ctx.currentTime;
  const safeStreak = Math.max(1, streak);
  const baseIdx = Math.min(safeStreak - 1, C_PENTATONIC_HZ.length - 2);
  const firstHz = C_PENTATONIC_HZ[baseIdx];
  const secondHz = C_PENTATONIC_HZ[Math.min(baseIdx + 1, C_PENTATONIC_HZ.length - 1)];

  scheduleCelestaNote(ctx, firstHz, now, 0.24, 0.11);
  scheduleCelestaNote(ctx, secondHz, now + 0.055, 0.34, 0.125);
  if (safeStreak >= 3) {
    const highHz = C_PENTATONIC_HZ[C_PENTATONIC_HZ.length - 1];
    scheduleCelestaNote(ctx, highHz, now + 0.11, 0.42, 0.08);
  }
}

/** 200ms delicate ascending celesta shimmer for Wave Peek / Flash Wave */
export function playFlashWave(soundEnabled: boolean): void {
  if (!soundEnabled) return;
  const ctx = getMemoryAudioContext();
  if (!ctx) return;

  stopSustainedMemoryVoices(0.04);
  const now = ctx.currentTime;
  const notes = [C_PENTATONIC_HZ[0], C_PENTATONIC_HZ[2], C_PENTATONIC_HZ[3], C_PENTATONIC_HZ[5]];
  notes.forEach((hz, idx) => {
    scheduleCelestaNote(ctx, hz, now + idx * 0.045, 0.24, 0.075);
  });
}

/** Soft damped porcelain double-tap on mismatch (never jarring) */
export function playMismatch(soundEnabled: boolean): void {
  if (!soundEnabled) return;
  const ctx = getMemoryAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const tapOffsets = [0, 0.068];
  const freqs = [293.66, 246.94]; // soft damped D4 -> B3 wood/porcelain touch

  tapOffsets.forEach((offset, idx) => {
    const startAt = now + offset;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freqs[idx], startAt);
    osc.frequency.exponentialRampToValueAtTime(freqs[idx] * 0.88, startAt + 0.06);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.setValueAtTime(620, startAt);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(idx === 0 ? 0.075 : 0.055, startAt + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.075);

    osc.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startAt);
    osc.stop(startAt + 0.085);
  });
}

/** Calm celesta modal cue (ascending open, settling close) */
export function playModalCue(open: boolean, soundEnabled: boolean): void {
  if (!soundEnabled) return;
  const ctx = getMemoryAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  if (open) {
    scheduleCelestaNote(ctx, C_PENTATONIC_HZ[0], now, 0.16, 0.06);
    scheduleCelestaNote(ctx, C_PENTATONIC_HZ[2], now + 0.035, 0.2, 0.065);
  } else {
    scheduleCelestaNote(ctx, C_PENTATONIC_HZ[2], now, 0.14, 0.055);
    scheduleCelestaNote(ctx, C_PENTATONIC_HZ[0], now + 0.035, 0.18, 0.05);
  }
}

/** Calm C Pentatonic celesta harmonic chord swell on completion */
export function playVictorySwell(soundEnabled: boolean): void {
  if (!soundEnabled) return;
  const ctx = getMemoryAudioContext();
  if (!ctx) return;

  stopSustainedMemoryVoices(0.04);
  const now = ctx.currentTime;
  const chord = [
    C_PENTATONIC_HZ[0], // C5
    C_PENTATONIC_HZ[2], // E5
    C_PENTATONIC_HZ[3], // G5
    C_PENTATONIC_HZ[5], // C6
  ];
  chord.forEach((hz, idx) => {
    scheduleCelestaNote(ctx, hz, now + idx * 0.07, 0.72, 0.095);
  });
}

export type MemoryHapticKind = "flip" | "match" | "streak" | "victory" | "mismatch";

export function triggerMemoryHaptic(
  kind: MemoryHapticKind,
  vibrationsEnabled: boolean
): void {
  if (!vibrationsEnabled) return;
  try {
    if (kind === "flip") {
      void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate(8);
        }
      });
    } else if (kind === "match") {
      void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate(14);
        }
      });
    } else if (kind === "streak" || kind === "victory") {
      void Haptics.notification({ type: NotificationType.Success }).catch(() => {
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate([12, 35, 16]);
        }
      });
    } else if (kind === "mismatch") {
      void Haptics.notification({ type: NotificationType.Warning }).catch(() => {
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate(10);
        }
      });
    }
  } catch {
    // Ignore unsupported haptic environments
  }
}
