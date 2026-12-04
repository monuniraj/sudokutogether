import { getSettings } from "../../utils/storageEngine";
import { playMoCarouselAirWhoosh } from "../../utils/soundEffects";

/**
 * Shared Web Audio Engine for Block Sync (Home UI + Board Gameplay).
 * Acoustic family: Matte-Silicone cushion thuds + warm Zen Marimba/Chime
 * tuned to C Major Pentatonic (C5, D5, E5, G5, A5, C6) with dynamics compression
 * and sustained voice-tail protection.
 */

const BLOCKS_C_PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5] as const;

export interface ActiveSustainedAudioVoice {
  gain: GainNode;
  oscs: OscillatorNode[];
}

export const activeSustainedBlocksVoices = new Set<ActiveSustainedAudioVoice>();

let sharedBlocksAudioCtx: AudioContext | null = null;
let sharedBlocksMasterGain: GainNode | null = null;

export function getBlocksAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!sharedBlocksAudioCtx || sharedBlocksAudioCtx.state === "closed") {
      const AudioCtx =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.value = 1.05;

      // Master bus soft compressor prevents multi-note marimba clipping on loud speakers
      if (typeof ctx.createDynamicsCompressor === "function") {
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-10, ctx.currentTime);
        compressor.knee.setValueAtTime(12, ctx.currentTime);
        compressor.ratio.setValueAtTime(4.5, ctx.currentTime);
        compressor.attack.setValueAtTime(0.002, ctx.currentTime);
        compressor.release.setValueAtTime(0.12, ctx.currentTime);
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);
      } else {
        masterGain.connect(ctx.destination);
      }

      sharedBlocksAudioCtx = ctx;
      sharedBlocksMasterGain = masterGain;
    }
    if (sharedBlocksAudioCtx.state === "suspended") {
      void sharedBlocksAudioCtx.resume().catch(() => {});
    }
    return sharedBlocksAudioCtx;
  } catch {
    return null;
  }
}

export function getBlocksAudioOutput(ctx: AudioContext): AudioNode {
  return sharedBlocksMasterGain ?? ctx.destination;
}

export function stopSustainedBlocksAudio(fadeSeconds = 0.05): void {
  const ctx = sharedBlocksAudioCtx;
  if (!ctx) {
    activeSustainedBlocksVoices.clear();
    return;
  }
  const now = ctx.currentTime;
  activeSustainedBlocksVoices.forEach((voice) => {
    try {
      voice.gain.gain.cancelScheduledValues(now);
      const currentVal = Math.max(0.0001, voice.gain.gain.value || 0.0001);
      voice.gain.gain.setValueAtTime(currentVal, now);
      voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSeconds);
      voice.oscs.forEach((osc) => {
        try {
          osc.stop(now + fadeSeconds + 0.015);
        } catch {
          // Ignore already stopped oscillators
        }
      });
    } catch {
      // Ignore disposed voices
    }
  });
  activeSustainedBlocksVoices.clear();
}

/**
 * Zone 2 — Block Sync Signature Material Popup / Sheet Cue:
 * Warm matte-silicone thud paired with a gentle C Major Pentatonic zen chime
 * (replaces Sudoku wooden knock across Block Sync full modals & sheets).
 */
export function playBlocksSignatureModalCue(
  open: boolean,
  soundEnabled = true
): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    stopSustainedBlocksAudio(0.035);
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);

    // 1. Warm matte-silicone cushion body transient
    const bodyOsc = ctx.createOscillator();
    const bodyFilter = ctx.createBiquadFilter();
    const bodyGain = ctx.createGain();
    bodyOsc.type = "sine";
    bodyOsc.frequency.setValueAtTime(open ? 155 : 135, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(open ? 82 : 68, now + 0.048);

    bodyFilter.type = "lowpass";
    bodyFilter.frequency.setValueAtTime(380, now);

    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(open ? 0.11 : 0.075, now + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.062);

    bodyOsc.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(output);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.068);

    // 2. Soft C Major Pentatonic zen chime harmonic
    const chimeNotes = open
      ? [BLOCKS_C_PENTATONIC_HZ[0], BLOCKS_C_PENTATONIC_HZ[3]] // C5 -> G5
      : [BLOCKS_C_PENTATONIC_HZ[2], BLOCKS_C_PENTATONIC_HZ[0]]; // E5 -> C5

    chimeNotes.forEach((freq, idx) => {
      const startAt = now + idx * 0.042;
      const dur = idx === 0 ? 0.14 : 0.21;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startAt);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2100, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(open ? 0.072 : 0.048, startAt + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

      const voice: ActiveSustainedAudioVoice = { gain, oscs: [osc] };
      activeSustainedBlocksVoices.add(voice);
      osc.onended = () => {
        activeSustainedBlocksVoices.delete(voice);
      };

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(output);
      osc.start(startAt);
      osc.stop(startAt + dur + 0.02);
    });
  } catch {
    // Ignore unsupported Web Audio environments
  }
}

/**
 * Zone 3 — Block Sync 3D Tumbler Rotation Audio:
 * ~240ms silky air-whoosh wave ending in a whisper-soft silicone settle cue.
 */
export function playBlocksTumblerWhoosh(soundEnabled = true): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  stopSustainedBlocksAudio(0.03);
  playMoCarouselAirWhoosh(ctx, getBlocksAudioOutput(ctx), soundEnabled, "silicone");
}

/**
 * Tabletop Board Opening Choreography Audio:
 * Warm matte-silicone cushion breath + soft rising C Major Pentatonic chord
 * (0ms onset, ±3% organic drift, tracked in activeSustainedBlocksVoices).
 */
export function playBlocksBoardOpenChime(soundEnabled = true): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    stopSustainedBlocksAudio(0.035);
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);
    const drift = 0.97 + Math.random() * 0.06;

    // 1. Soft tabletop silicone settle thud at 0ms
    const padOsc = ctx.createOscillator();
    const padFilter = ctx.createBiquadFilter();
    const padGain = ctx.createGain();
    padOsc.type = "sine";
    padOsc.frequency.setValueAtTime(145 * drift, now);
    padOsc.frequency.exponentialRampToValueAtTime(72 * drift, now + 0.068);
    padFilter.type = "lowpass";
    padFilter.frequency.setValueAtTime(360, now);
    padGain.gain.setValueAtTime(0.0001, now);
    padGain.gain.linearRampToValueAtTime(0.11, now + 0.004);
    padGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    padOsc.connect(padFilter);
    padFilter.connect(padGain);
    padGain.connect(output);
    padOsc.start(now);
    padOsc.stop(now + 0.092);

    // 2. Gentle warm C5 -> E5 -> G5 pentatonic bloom
    const notes = [BLOCKS_C_PENTATONIC_HZ[0], BLOCKS_C_PENTATONIC_HZ[2], BLOCKS_C_PENTATONIC_HZ[3]];
    notes.forEach((baseFreq, idx) => {
      const startAt = now + idx * 0.052;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(baseFreq * drift, startAt);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2050, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(0.072 - idx * 0.008, startAt + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.24);

      const voice: ActiveSustainedAudioVoice = { gain, oscs: [osc] };
      activeSustainedBlocksVoices.add(voice);
      osc.onended = () => {
        activeSustainedBlocksVoices.delete(voice);
      };

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(output);
      osc.start(startAt);
      osc.stop(startAt + 0.26);
    });
  } catch {
    // Ignore unsupported Web Audio environments
  }
}

/**
 * Staggered 3-piece tray deal tick: crisp, feather-light silicone pop
 * stepping subtly up the C Major Pentatonic scale across slots 0, 1, 2.
 */
export function playBlocksTrayDealTick(
  slotIndex: number,
  soundEnabled = true
): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);
    const drift = 0.96 + Math.random() * 0.08;
    const clampedSlot = Math.max(0, Math.min(2, slotIndex));
    const pentatonicHz = BLOCKS_C_PENTATONIC_HZ[clampedSlot] * drift;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(pentatonicHz * 0.72, now);
    osc.frequency.exponentialRampToValueAtTime(pentatonicHz, now + 0.026);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1650, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.052);

    const voice: ActiveSustainedAudioVoice = { gain, oscs: [osc] };
    activeSustainedBlocksVoices.add(voice);
    osc.onended = () => {
      activeSustainedBlocksVoices.delete(voice);
    };

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(output);
    osc.start(now);
    osc.stop(now + 0.058);
  } catch {
    // Ignore unsupported Web Audio environments
  }
}

/**
 * Rich 3-Layer Royal Celebration Fanfare for Block Sync wins / NEW RECORD! / #1 podium:
 * - Layer A: Warm C3 + G3 low-end harmonic swell cushion
 * - Layer B: Rising 5-note C Major Pentatonic (G4 -> C5 -> E5 -> G5 -> C6) detuned chorus fanfare
 * - Layer C: 1.4s shimmering crystal harmonic tail (C6 + E6 + G6)
 * Always starts at 0ms onset, respects soundEnabled, and tracks all voices in activeSustainedBlocksVoices.
 */
export function playBlocksRoyalFanfare(soundEnabled = true): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    stopSustainedBlocksAudio(0.04);
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);

    // Layer A: Warm low-end harmonic cushion (C3 130.81Hz + G3 196.00Hz)
    const cushionFilter = ctx.createBiquadFilter();
    cushionFilter.type = "lowpass";
    cushionFilter.frequency.setValueAtTime(480, now);
    cushionFilter.Q.setValueAtTime(0.6, now);
    cushionFilter.connect(output);

    [130.81, 196.0].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.1, now + 0.055);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

      const voice: ActiveSustainedAudioVoice = { gain, oscs: [osc] };
      activeSustainedBlocksVoices.add(voice);
      osc.onended = () => {
        activeSustainedBlocksVoices.delete(voice);
      };

      osc.connect(gain);
      gain.connect(cushionFilter);
      osc.start(now);
      osc.stop(now + 1.48);
    });

    // Layer B: Rising 5-note C Major Pentatonic fanfare (G4 -> C5 -> E5 -> G5 -> C6)
    const fanfareFilter = ctx.createBiquadFilter();
    fanfareFilter.type = "lowpass";
    fanfareFilter.frequency.setValueAtTime(2950, now);
    fanfareFilter.Q.setValueAtTime(0.7, now);
    fanfareFilter.connect(output);

    const fanfareNotes = [392.0, 523.25, 659.25, 783.99, 1046.5];
    const fanfareOffsets = [0, 0.068, 0.136, 0.204, 0.278];
    fanfareNotes.forEach((freq, idx) => {
      const startAt = now + fanfareOffsets[idx];
      const isPeak = idx === fanfareNotes.length - 1;
      const sustainEnd = startAt + (isPeak ? 0.92 : 0.56);

      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const voiceGain = ctx.createGain();
      const overtoneGain = ctx.createGain();

      oscA.type = "sine";
      oscA.frequency.setValueAtTime(freq * 0.9968, startAt);

      oscB.type = "triangle";
      oscB.frequency.setValueAtTime(freq * 1.0032, startAt);

      overtone.type = "sine";
      overtone.frequency.setValueAtTime(freq * 2, startAt);

      voiceGain.gain.setValueAtTime(0.0001, startAt);
      voiceGain.gain.linearRampToValueAtTime(isPeak ? 0.16 : 0.125, startAt + 0.012);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, sustainEnd);

      overtoneGain.gain.setValueAtTime(0.0001, startAt);
      overtoneGain.gain.linearRampToValueAtTime(isPeak ? 0.036 : 0.022, startAt + 0.012);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.36);

      const voice: ActiveSustainedAudioVoice = {
        gain: voiceGain,
        oscs: [oscA, oscB, overtone],
      };
      activeSustainedBlocksVoices.add(voice);
      oscA.onended = () => {
        activeSustainedBlocksVoices.delete(voice);
      };

      oscA.connect(voiceGain);
      oscB.connect(voiceGain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(voiceGain);
      voiceGain.connect(fanfareFilter);

      oscA.start(startAt);
      oscB.start(startAt);
      overtone.start(startAt);
      oscA.stop(sustainEnd + 0.02);
      oscB.stop(sustainEnd + 0.02);
      overtone.stop(startAt + 0.38);
    });

    // Layer C: 1.4s Shimmering crystal harmonic tail (C6 + E6 + G6)
    const tailFilter = ctx.createBiquadFilter();
    tailFilter.type = "lowpass";
    tailFilter.frequency.setValueAtTime(3400, now);
    tailFilter.connect(output);

    [1046.5, 1318.51, 1567.98].forEach((freq, idx) => {
      const tailStart = now + 0.28 + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, tailStart);

      gain.gain.setValueAtTime(0.0001, tailStart);
      gain.gain.linearRampToValueAtTime(0.042 - idx * 0.006, tailStart + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, tailStart + 1.4);

      const voice: ActiveSustainedAudioVoice = { gain, oscs: [osc] };
      activeSustainedBlocksVoices.add(voice);
      osc.onended = () => {
        activeSustainedBlocksVoices.delete(voice);
      };

      osc.connect(gain);
      gain.connect(tailFilter);
      osc.start(tailStart);
      osc.stop(tailStart + 1.43);
    });
  } catch {
    // Ignore unsupported Web Audio environments
  }
}
