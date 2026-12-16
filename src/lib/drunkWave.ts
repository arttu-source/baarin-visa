// The shared drunken wave: one slow oscillator that the picture and the music both follow.
// Pure maths: no React, no three.js, no audio.

/** Below this promille the screen and the music stay clean. */
export const WAVE_START = 0.5;
/** At this promille and above the wave is as strong as it gets. */
export const WAVE_FULL = 3;
/** Speed of the slow wobble, in cycles per second. */
export const WAVE_HZ = 0.22;

/** 0 = clean, 1 = full wobble. Gentle around 1 ‰, full at 3 ‰ and above. */
export function waveStrength(promille: number): number {
  const x = Math.min(1, Math.max(0, (promille - WAVE_START) / (WAVE_FULL - WAVE_START)));
  return x * (0.7 + 0.3 * x);
}

/** Where the wave is right now, from -1 to 1. */
export function wavePhase(seconds: number): number {
  return Math.sin(2 * Math.PI * WAVE_HZ * seconds);
}
