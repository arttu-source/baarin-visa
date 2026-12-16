// Aurora colours by answer rarity (0 = obvious, 80 = very rare). Pure: no React, no three.js.
// One colour per aurora curtain, back to front.
export type AuroraPalette = readonly [string, string, string];

const TIERS: { from: number; palette: AuroraPalette }[] = [
  { from: 60, palette: ["#ffd45f", "#ff7a4f", "#ff4f8f"] }, // gold and fire: a very deep cut
  { from: 45, palette: ["#ff5fb0", "#ff8a5f", "#c05bff"] }, // pink and magenta
  { from: 30, palette: ["#9b6bff", "#d65bff", "#5fa8ff"] }, // violet
  { from: 14, palette: ["#3fd0ff", "#4f8fff", "#8f6bff"] }, // icy blue
  { from: 0, palette: ["#4dff9f", "#35e0c4", "#7ab8ff"] }, // classic green
];

export function auroraPalette(rarity: number): AuroraPalette {
  const tier = TIERS.find((t) => rarity >= t.from);
  return (tier ?? TIERS[TIERS.length - 1])!.palette;
}
