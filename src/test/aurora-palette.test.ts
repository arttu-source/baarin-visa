import { describe, expect, it } from "vitest";
import { auroraPalette } from "@/components/bar/auroraPalette";
import { MAX_RARITY } from "@/lib/barRules";

describe("aurora palette", () => {
  it("gives common answers the classic green and the rarest a different one", () => {
    expect(auroraPalette(0)[0]).toBe("#4dff9f");
    expect(auroraPalette(MAX_RARITY)[0]).not.toBe(auroraPalette(0)[0]);
  });

  it("changes colour at each tier boundary and stays valid across the whole range", () => {
    const seen = new Set<string>();
    for (let r = 0; r <= MAX_RARITY; r++) {
      const palette = auroraPalette(r);
      expect(palette).toHaveLength(3);
      for (const color of palette) expect(color).toMatch(/^#[0-9a-f]{6}$/);
      seen.add(palette.join());
    }
    expect(seen.size).toBe(5);
    expect(auroraPalette(13)).not.toEqual(auroraPalette(14));
    expect(auroraPalette(59)).not.toEqual(auroraPalette(60));
  });

  it("treats out-of-range values as the nearest tier", () => {
    expect(auroraPalette(-5)).toEqual(auroraPalette(0));
    expect(auroraPalette(500)).toEqual(auroraPalette(MAX_RARITY));
  });
});
