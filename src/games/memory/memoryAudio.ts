import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { playMoCarouselAirWhoosh } from "../../utils/soundEffects";

/**
 * Single-Audio-Owner Web Audio synthesizer for Memory Sync.
 * - Gameplay family: Porcelain-Silk & Crystal Celesta tuned to C Pentatonic Major
 * - UI Zone 2 Popup Signature: Silk-Porcelain & Ceramic-Kalimba tuned to G Major Pentatonic
 * - UI Zone 3 Tumbler Motion: Aerodynamic Silk-Whoosh + Whisper-Soft Card Settle
 */

const C_PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5] as const;
const G_PENTATONIC_HZ = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 987.77] as const;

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

export function stopSustainedMemoryVoices(fadeSec = 0.05): void {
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

function scheduleCeramicKalimbaPluck(
  ctx: AudioContext,
  freqHz: number,
  startAt: number,
  durationSec: number,
  peakGain: number
): void {
  const voiceGain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2800, startAt);
  filter.Q.setValueAtTime(0.9, startAt);

  const fundamental = ctx.createOscillator();
  fundamental.type = "sine";
  fundamental.frequency.setValueAtTime(freqHz, startAt);

  const ceramicOvertone = ctx.createOscillator();
  ceramicOvertone.type = "triangle";
  ceramicOvertone.frequency.setValueAtTime(freqHz * 2.02, startAt);

  const overtoneGain = ctx.createGain();
  overtoneGain.gain.setValueAtTime(0.24, startAt);
  overtoneGain.gain.exponentialRampToValueAtTime(0.001, startAt + durationSec * 0.48);

  voiceGain.gain.setValueAtTime(0.0001, startAt);
  voiceGain.gain.linearRampToValueAtTime(peakGain, startAt + 0.003);
  voiceGain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

  fundamental.connect(filter);
  ceramicOvertone.connect(overtoneGain);
  overtoneGain.connect(filter);
  filter.connect(voiceGain);
  voiceGain.connect(ctx.destination);

  registerSustainedVoice(voiceGain, durationSec);

  fundamental.start(startAt);
  ceramicOvertone.start(startAt);
  fundamental.stop(startAt + durationSec + 0.02);
  ceramicOvertone.stop(startAt + durationSec + 0.02);
}

/**
 * Zone 2 — Memory Sync Signature Modal/Sheet Cue:
 * Sweet silk-porcelain & ceramic-kalimba 'ting-ting' harmonic in G Major Pentatonic.
 */
export function playMemorySignatureModalCue(
  open: boolean,
  soundEnabled: boolean
): void {
  if (!soundEnabled) return;
  const ctx = getMemoryAudioContext();
  if (!ctx) return;

  stopSustainedMemoryVoices(0.035);
  const now = ctx.currentTime;
  if (open) {
    // G5 (783.99Hz) -> B5 (987.77Hz) delicate ceramic-kalimba 'ting-ting'
    scheduleCeramicKalimbaPluck(ctx, G_PENTATONIC_HZ[5], now, 0.16, 0.068);
    scheduleCeramicKalimbaPluck(ctx, G_PENTATONIC_HZ[7], now + 0.045, 0.23, 0.072);
  } else {
    // B5 -> G5 soft porcelain settle
    scheduleCeramicKalimbaPluck(ctx, G_PENTATONIC_HZ[7], now, 0.12, 0.046);
    scheduleCeramicKalimbaPluck(ctx, G_PENTATONIC_HZ[5], now + 0.04, 0.16, 0.042);
  }
}

/** Zone 3 — Memory Sync 3D Tumbler Rotation: ~240ms silky air-whoosh + whisper-soft G Major Pentatonic porcelain settle */
export function playMemoryTumblerWhoosh(soundEnabled: boolean): void {
  if (!soundEnabled) return;
  const ctx = getMemoryAudioContext();
  if (!ctx) return;

  stopSustainedMemoryVoices(0.03);
  playMoCarouselAirWhoosh(ctx, ctx.destination, soundEnabled, "silk");
  const now = ctx.currentTime;
  scheduleCeramicKalimbaPluck(ctx, G_PENTATONIC_HZ[5], now + 0.175, 0.14, 0.022);
}

/** Calm modal cue (delegates to G Major Pentatonic silk-porcelain signature) */
export function playModalCue(open: boolean, soundEnabled: boolean): void {
  playMemorySignatureModalCue(open, soundEnabled);
}

/**
 * Single rich, full-bodied G Major Pentatonic porcelain-ceramic game-start signature sound:
 * - Warm G3 + D4 ceramic/kalimbic body cushion
 * - Silky ascending G4 -> B4 -> D5 -> G5 crystalline launch brush
 * Played alone (suppressing UI click/modal cues) with 0ms onset & Audio Tail Protection.
 */
export function playMemoryGameStart(soundEnabled: boolean): void {
  if (!soundEnabled) return;
  const ctx = getMemoryAudioContext();
  if (!ctx) return;

  stopSustainedMemoryVoices(0.03);
  const now = ctx.currentTime;

  // Warm G3 + D4 ceramic foundation cushion
  const bodyFilter = ctx.createBiquadFilter();
  bodyFilter.type = "lowpass";
  bodyFilter.frequency.setValueAtTime(680, now);
  bodyFilter.Q.setValueAtTime(0.65, now);
  bodyFilter.connect(ctx.destination);

  [196.0, 293.66].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(idx === 0 ? 0.11 : 0.082, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.54);

    registerSustainedVoice(gain, 0.56);
    osc.connect(gain);
    gain.connect(bodyFilter);
    osc.start(now);
    osc.stop(now + 0.57);
  });

  // Rising G Major Pentatonic crystalline bloom (G4 -> B4 -> D5 -> G5)
  const bloomHz = [392.0, 493.88, 587.33, 783.99];
  bloomHz.forEach((hz, idx) => {
    const startAt = now + idx * 0.034;
    const isPeak = idx === bloomHz.length - 1;
    scheduleCeramicKalimbaPluck(ctx, hz, startAt, isPeak ? 0.48 : 0.3, isPeak ? 0.095 : 0.072);
  });
}

function schedulePorcelainCardThap(
  ctx: AudioContext,
  bodyHz: number,
  startAt: number,
  bodyPeak: number,
  swishPeak: number
): void {
  // Warm low-mid tactile porcelain thud ("thap")
  const thudOsc = ctx.createOscillator();
  thudOsc.type = "triangle";
  thudOsc.frequency.setValueAtTime(bodyHz * 1.18, startAt);
  thudOsc.frequency.exponentialRampToValueAtTime(Math.max(110, bodyHz * 0.72), startAt + 0.048);

  const thudLowpass = ctx.createBiquadFilter();
  thudLowpass.type = "lowpass";
  thudLowpass.frequency.setValueAtTime(480, startAt);
  thudLowpass.Q.setValueAtTime(0.7, startAt);

  const thudGain = ctx.createGain();
  thudGain.gain.setValueAtTime(0.0001, startAt);
  thudGain.gain.linearRampToValueAtTime(bodyPeak, startAt + 0.004);
  thudGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.058);

  registerSustainedVoice(thudGain, 0.065);
  thudOsc.connect(thudLowpass);
  thudLowpass.connect(thudGain);
  thudGain.connect(ctx.destination);
  thudOsc.start(startAt);
  thudOsc.stop(startAt + 0.068);

  // Gentle aerodynamic silk card-turn swish
  const noise = ctx.createBufferSource();
  noise.buffer = getSilkNoiseBuffer(ctx);

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = "bandpass";
  bandpass.frequency.setValueAtTime(1180, startAt);
  bandpass.frequency.exponentialRampToValueAtTime(1850, startAt + 0.045);
  bandpass.Q.setValueAtTime(1.25, startAt);

  const swishGain = ctx.createGain();
  swishGain.gain.setValueAtTime(0.0001, startAt);
  swishGain.gain.linearRampToValueAtTime(swishPeak, startAt + 0.007);
  swishGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.052);

  registerSustainedVoice(swishGain, 0.06);
  noise.connect(bandpass);
  bandpass.connect(swishGain);
  swishGain.connect(ctx.destination);
  noise.start(startAt);
  noise.stop(startAt + 0.062);
}

/**
 * Row-by-row Memorize preview card-flip flutter ("thap-thap-thap") synchronized at 35ms/row,
 * tuned gently to lower G Major Pentatonic porcelain body frequencies with 0ms onset & tail protection.
 */
export function playMemoryCardCascadeFlip(
  soundEnabled: boolean,
  rowCount: number
): void {
  if (!soundEnabled) return;
  const ctx = getMemoryAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const safeRows = Math.min(8, Math.max(1, Math.round(rowCount)));
  // G Major Pentatonic lower octave body resonances (G3, A3, B3, D4, E4, G4)
  const cascadeHz = [196.0, 220.0, 246.94, 293.66, 329.63, 392.0];

  for (let row = 0; row < safeRows; row++) {
    const startAt = now + row * 0.035;
    const hz = cascadeHz[row % cascadeHz.length];
    const ampScale = 1 - row * 0.06;
    schedulePorcelainCardThap(ctx, hz, startAt, 0.058 * ampScale, 0.042 * ampScale);
  }
}

/**
 * Crisp synchronized "thap-thap" porcelain settle cue when preview cards flip face-down to begin play.
 */
export function playMemoryCardSettleCue(soundEnabled: boolean): void {
  if (!soundEnabled) return;
  const ctx = getMemoryAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  schedulePorcelainCardThap(ctx, 293.66, now, 0.062, 0.038);
  schedulePorcelainCardThap(ctx, 196.0, now + 0.052, 0.052, 0.03);
}

/**
 * Delicate G Major Pentatonic Harmonic Crystal Bell Shimmer:
 * soft G5 + B5 sine/triangle overtones (0ms onset, Audio Tail Protection)
 * designed to blend smoothly with the 3-layer Royal Celebration Fanfare with zero noise clash.
 */
export function playMemoryPairSlideGlide(soundEnabled: boolean): void {
  if (!soundEnabled) return;
  const ctx = getMemoryAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const shimmerFilter = ctx.createBiquadFilter();
  shimmerFilter.type = "lowpass";
  shimmerFilter.frequency.setValueAtTime(2600, now);
  shimmerFilter.Q.setValueAtTime(0.65, now);
  shimmerFilter.connect(ctx.destination);

  // Delicate low-volume G5 (783.99Hz) + B5 (987.77Hz) crystal bell shimmer
  const bellNotes = [G_PENTATONIC_HZ[5], G_PENTATONIC_HZ[7]];
  bellNotes.forEach((hz, idx) => {
    const startAt = now + idx * 0.055;
    const sustainSec = idx === 0 ? 0.34 : 0.42;

    const fundOsc = ctx.createOscillator();
    fundOsc.type = "sine";
    fundOsc.frequency.setValueAtTime(hz, startAt);

    const overtoneOsc = ctx.createOscillator();
    overtoneOsc.type = "triangle";
    overtoneOsc.frequency.setValueAtTime(hz * 2, startAt);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, startAt);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.16);

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, startAt);
    voiceGain.gain.linearRampToValueAtTime(idx === 0 ? 0.028 : 0.032, startAt + 0.008);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, startAt + sustainSec);

    registerSustainedVoice(voiceGain, sustainSec + idx * 0.055);
    fundOsc.connect(voiceGain);
    overtoneOsc.connect(overtoneGain);
    overtoneGain.connect(voiceGain);
    voiceGain.connect(shimmerFilter);

    fundOsc.start(startAt);
    overtoneOsc.start(startAt);
    fundOsc.stop(startAt + sustainSec + 0.02);
    overtoneOsc.stop(startAt + 0.19);
  });
}

/**
 * Rich 3-Layer G Major Pentatonic Royal Celebration Fanfare on Memory Sync victory:
 * - Layer A: Warm low-end ceramic/kalimbic cushion (G3 + D4, soft attack, ~1.8s sustain)
 * - Layer B: Rising G Major Pentatonic arpeggio (D4 -> G4 -> B4 -> D5 -> G5 -> B5) with 2x crystalline overtones
 * - Layer C: 1.4s glass-harmonic shimmer tail (G5 + B5 + D6)
 * Keeps playVictorySwell export name with 0ms onset & full Audio Tail Protection.
 */
export function playVictorySwell(soundEnabled: boolean): void {
  if (!soundEnabled) return;
  const ctx = getMemoryAudioContext();
  if (!ctx) return;

  stopSustainedMemoryVoices(0.04);
  const now = ctx.currentTime;

  // Layer A: Warm low-end ceramic/kalimbic cushion (G3 196Hz + D4 293.66Hz, ~1.8s sustain)
  const cushionFilter = ctx.createBiquadFilter();
  cushionFilter.type = "lowpass";
  cushionFilter.frequency.setValueAtTime(520, now);
  cushionFilter.Q.setValueAtTime(0.6, now);
  cushionFilter.connect(ctx.destination);

  [196.0, 293.66].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(idx === 0 ? 0.115 : 0.085, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

    registerSustainedVoice(gain, 1.82);
    osc.connect(gain);
    gain.connect(cushionFilter);
    osc.start(now);
    osc.stop(now + 1.84);
  });

  // Layer B: Rising G Major Pentatonic fanfare (D4 -> G4 -> B4 -> D5 -> G5 -> B5) with 2x overtones
  const arpeggioNotes = [293.66, 392.0, 493.88, 587.33, 783.99, 987.77];
  const arpeggioOffsets = [0, 0.062, 0.124, 0.186, 0.248, 0.315];

  arpeggioNotes.forEach((hz, idx) => {
    const startAt = now + arpeggioOffsets[idx];
    const isPeak = idx === arpeggioNotes.length - 1;
    const sustainSec = isPeak ? 0.96 : 0.56;
    const voiceGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(3200, startAt);
    filter.Q.setValueAtTime(0.75, startAt);

    const oscA = ctx.createOscillator();
    oscA.type = "sine";
    oscA.frequency.setValueAtTime(hz * 0.997, startAt);

    const oscB = ctx.createOscillator();
    oscB.type = "triangle";
    oscB.frequency.setValueAtTime(hz * 1.003, startAt);

    const crystalOvertone = ctx.createOscillator();
    crystalOvertone.type = "sine";
    crystalOvertone.frequency.setValueAtTime(hz * 2, startAt);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.0001, startAt);
    overtoneGain.gain.linearRampToValueAtTime(isPeak ? 0.28 : 0.2, startAt + 0.01);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.42);

    voiceGain.gain.setValueAtTime(0.0001, startAt);
    voiceGain.gain.linearRampToValueAtTime(isPeak ? 0.125 : 0.098, startAt + 0.01);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, startAt + sustainSec);

    oscA.connect(filter);
    oscB.connect(filter);
    crystalOvertone.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(voiceGain);
    voiceGain.connect(ctx.destination);

    registerSustainedVoice(voiceGain, sustainSec);

    oscA.start(startAt);
    oscB.start(startAt);
    crystalOvertone.start(startAt);
    oscA.stop(startAt + sustainSec + 0.02);
    oscB.stop(startAt + sustainSec + 0.02);
    crystalOvertone.stop(startAt + 0.45);
  });

  // Layer C: 1.4s Glass-harmonic shimmer tail (G5 + B5 + D6)
  const tailFilter = ctx.createBiquadFilter();
  tailFilter.type = "lowpass";
  tailFilter.frequency.setValueAtTime(3600, now);
  tailFilter.connect(ctx.destination);

  [783.99, 987.77, 1174.66].forEach((hz, idx) => {
    const tailStart = now + 0.33 + idx * 0.045;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(hz, tailStart);

    gain.gain.setValueAtTime(0.0001, tailStart);
    gain.gain.linearRampToValueAtTime(0.038 - idx * 0.005, tailStart + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, tailStart + 1.4);

    registerSustainedVoice(gain, 1.45 + idx * 0.045);
    osc.connect(gain);
    gain.connect(tailFilter);
    osc.start(tailStart);
    osc.stop(tailStart + 1.43);
  });
}

/**
 * Beat 3 Score Roll-Up: ultra-soft ceramic micro-tick (~40ms, low gain)
 * tuned along upper G Major Pentatonic with subtle ascending step variation.
 */
export function playScoreCountTick(soundEnabled: boolean, stepIndex = 0): void {
  if (!soundEnabled) return;
  const ctx = getMemoryAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const tickScaleHz = [783.99, 880.0, 987.77, 1174.66, 1318.51] as const;
  const baseHz = tickScaleHz[Math.max(0, stepIndex) % tickScaleHz.length];

  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(baseHz, now);

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = "bandpass";
  bandpass.frequency.setValueAtTime(baseHz * 1.15, now);
  bandpass.Q.setValueAtTime(1.8, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.024, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);

  osc.connect(bandpass);
  bandpass.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.048);
}

/**
 * Beat 4 Delayed Dopamine Sweep: warm, airy glass harmonic chime (~260ms)
 * in G Major Pentatonic (D5 -> G5 -> B5) when percentile or hook card sweeps in.
 */
export function playPercentileSweepChime(soundEnabled: boolean): void {
  if (!soundEnabled) return;
  const ctx = getMemoryAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notesHz = [G_PENTATONIC_HZ[3], G_PENTATONIC_HZ[5], G_PENTATONIC_HZ[7]];
  notesHz.forEach((hz, idx) => {
    const startAt = now + idx * 0.045;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(hz, startAt);

    const overtone = ctx.createOscillator();
    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(hz * 2, startAt);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.14, startAt);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.14);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(3200, startAt);

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, startAt);
    voiceGain.gain.linearRampToValueAtTime(idx === 2 ? 0.052 : 0.042, startAt + 0.008);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.24);

    registerSustainedVoice(voiceGain, 0.26);
    osc.connect(filter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(voiceGain);
    voiceGain.connect(ctx.destination);

    osc.start(startAt);
    overtone.start(startAt);
    osc.stop(startAt + 0.26);
    overtone.stop(startAt + 0.16);
  });
}

/**
 * Live Mid-Game "NEW BEST!" Moment: crisp 2-note golden kalimba chime (~320ms)
 * in G Major Pentatonic (G5 -> D6).
 */
export function playMidGameNewBestChime(soundEnabled: boolean): void {
  if (!soundEnabled) return;
  const ctx = getMemoryAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  scheduleCeramicKalimbaPluck(ctx, G_PENTATONIC_HZ[5], now, 0.22, 0.062);
  scheduleCeramicKalimbaPluck(ctx, 1174.66, now + 0.075, 0.3, 0.072);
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
