import { describe, expect, it } from "vitest";
import { BARTENDERS, bartenderForDay } from "@/data/bartenders";
import { CATEGORIES } from "@/data/questions";
import { evaluateAnswer, matchAnswer } from "@/lib/answerEvaluator";
import {
  ROUNDS,
  drinkForRarity,
  isStrong,
  isRefused,
  judge,
  promille,
  rarityLabel,
  refusalLine,
  pureAlcoholCl,
  shareText,
  shuffledCategories,
} from "@/lib/barRules";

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

  it("treats drinks of 32 % and stronger as strong", () => {
    expect(isStrong(drinkForRarity(40))).toBe(false); // Minttuviina 21 %
    expect(isStrong(drinkForRarity(45))).toBe(true); // Salmari 32 %
    expect(isStrong(drinkForRarity(80))).toBe(true);
  });
});

describe("questions and answer matching", () => {
  it("has the starter categories, enough for seven rounds, with rarities between 0 and 80", () => {
    const prompts = CATEGORIES.map((c) => c.prompt);
    for (const prompt of [
      "Nimeä suomalainen kunta",
      "Asia, joka löytyy kesämökiltä",
      "Suomalainen artisti tai yhtye, jonka albumi on ollut Suomen albumilistan ykkönen",
      "Suomalainen ruoka tai herkku",
    ]) {
      expect(prompts).toContain(prompt);
    }
    expect(CATEGORIES.length).toBeGreaterThanOrEqual(ROUNDS);
    expect(new Set(shuffledCategories(() => 0.5).map((c) => c.id)).size).toBe(7);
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
    expect(matchAnswer(category("olympiavoittaja"), "nykänen")?.name).toBe("Matti Nykänen");
  });

  it("scores through the evaluator the game calls", async () => {
    expect(await evaluateAnswer(category("kunta"), "sotunga")).toEqual({
      matched: "Sottunga",
      rarity: 80,
    });
    expect(await evaluateAnswer(category("kunta"), "Tukholma")).toEqual({
      matched: null,
      rarity: null,
    });
  });
});

describe("bartender of the day", () => {
  it("rotates the seven characters by weekday, Sunday first", () => {
    expect(BARTENDERS).toHaveLength(7);
    expect([0, 1, 2, 3, 4, 5, 6].map((day) => bartenderForDay(day).name)).toEqual([
      "Kaurismäkeläinen ohjaaja",
      "90-luvun rallikuski",
      "Kallion runopoika",
      "Vanha iskelmätähti",
      "Ex-mäkihyppääjä",
      "Kyläkaupan keisari",
      "Ylen uutisankkuri",
    ]);
  });

  it("reacts in the day's own voice", async () => {
    const monday = bartenderForDay(1);
    const result = await judge(category("kunta"), "Sottunga", false, monday, 0);
    expect(monday.lines.pirtu).toContain(result.comment);
  });
});

describe("refusing unknown answers", () => {
  it("turns away an answer outside the dictionary while time remains", async () => {
    const host = bartenderForDay(0);
    const unknown = await judge(category("kunta"), "Hobittila", false, host, 0);
    expect(isRefused(unknown)).toBe(true);
    const empty = await judge(category("kunta"), "  ", false, host, 0);
    expect(isRefused(empty)).toBe(true);
  });

  it("accepts known answers, and serves water when time runs out", async () => {
    const host = bartenderForDay(0);
    expect(isRefused(await judge(category("kunta"), "Helsinki", false, host, 0))).toBe(false);
    const late = await judge(category("kunta"), "Hobittila", true, host, 0);
    expect(isRefused(late)).toBe(false);
    expect(late.drink.kind).toBe("vesi");
  });

  it("gives every bartender refusal lines in their own voice", () => {
    for (const b of BARTENDERS) {
      expect(b.lines.refuse.length).toBeGreaterThan(0);
      expect(b.lines.refuse).toContain(refusalLine(b, 0.99));
    }
  });
});

describe("rarity verdicts", () => {
  it("names how rare an answer was", () => {
    expect(rarityLabel(null)).toBe("Ei kelvannut");
    expect(rarityLabel(0)).toBe("Kaikkien tuntema");
    expect(rarityLabel(80)).toBe("Legendaarinen!");
    expect(rarityLabel(31)).toBe("Harvinainen");
  });
});

describe("totals and sharing", () => {
  it("adds up the strength of every drink served", async () => {
    const c = category("kunta");
    const host = bartenderForDay(0);
    const results = [
      await judge(c, "Sottunga", false, host, 0),
      await judge(c, "Helsinki", false, host, 0),
    ];
    expect(results[0]?.drink.abv).toBe(80);
    expect(promille(results)).toBeCloseTo(0.8);
    // 2 cl of 80 % pirtu plus a glass of water.
    expect(pureAlcoholCl(results)).toBeCloseTo(1.6);
  });

  it("copies one emoji per round, the bartender and the link", async () => {
    const c = category("kunta");
    const host = bartenderForDay(6);
    const results = [
      await judge(c, "Sottunga", false, host, 0),
      await judge(c, "Tukholma", false, host, 0),
    ];
    const lines = shareText(results, host.name, "https://example.com/").split("\n");
    expect(lines[1]).toBe("Tiskin takana: Ylen uutisankkuri");
    expect(lines[2]).toBe("🔥💧");
    expect(lines[3]).toContain("0,80 ‰");
    expect(lines.at(-1)).toBe("https://example.com/");
  });
});
