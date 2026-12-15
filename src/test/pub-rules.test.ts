import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/game/sim/data";
import { drinkForRarity, matchAnswer, promille, judge } from "@/game/sim/rules";

const category = (id: string) => {
  const found = CATEGORIES.find((c) => c.id === id);
  if (!found) throw new Error(id);
  return found;
};

describe("drink for rarity", () => {
  it("serves water for wrong or very common answers", () => {
    expect(drinkForRarity(null)).toMatchObject({ name: "Vesi", abv: 0 });
    expect(drinkForRarity(0)).toMatchObject({ name: "Vesi", abv: 0 });
  });

  it("climbs through the drink list as rarity rises", () => {
    const served = [8, 16, 25, 33, 40, 48, 55].map((r) => {
      const d = drinkForRarity(r);
      return [d.name, d.abv];
    });
    expect(served).toEqual([
      ["Kotikalja", 2.2],
      ["Keskiolut", 4.7],
      ["Lonkero", 5.5],
      ["Punaviini", 12],
      ["Minttuviina", 21],
      ["Salmari", 32],
      ["Koskenkorva", 38],
    ]);
  });

  it("serves pirtu at 60–80 % matching the rarity", () => {
    expect(drinkForRarity(60)).toMatchObject({ name: "Pirtu", abv: 60 });
    expect(drinkForRarity(73)).toMatchObject({ name: "Pirtu", abv: 73 });
    expect(drinkForRarity(80)).toMatchObject({ name: "Pirtu", abv: 80 });
  });
});

describe("answer matching", () => {
  it("has seven categories with rarities between 0 and 80", () => {
    expect(CATEGORIES).toHaveLength(7);
    for (const c of CATEGORIES) {
      for (const [rarity] of c.answers) {
        expect(rarity).toBeGreaterThanOrEqual(0);
        expect(rarity).toBeLessThanOrEqual(80);
      }
    }
  });

  it("ignores case and missing dots on ä and ö", () => {
    expect(matchAnswer(category("kunta"), "  jYVASKYLA ")?.name).toBe("Jyväskylä");
  });

  it("forgives a small typo but not a different word", () => {
    expect(matchAnswer(category("kunta"), "Rovanemi")?.name).toBe("Rovaniemi");
    expect(matchAnswer(category("kunta"), "Tukholma")).toBeNull();
    expect(matchAnswer(category("kunta"), "")).toBeNull();
  });

  it("accepts a surname for people", () => {
    expect(matchAnswer(category("urheilija"), "selänne")?.name).toBe("Teemu Selänne");
  });
});

describe("total alcohol", () => {
  it("adds up the strength of every drink served", () => {
    const c = category("kunta");
    const results = [judge(c, "Sottunga", false, 0), judge(c, "Helsinki", false, 0)];
    expect(results[0]?.drink.abv).toBe(80);
    expect(promille(results)).toBeCloseTo(0.8);
  });
});
