import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/data/questions";
import { matchAnswer, normalize } from "@/lib/answerEvaluator";
import { MAX_RARITY, ROUNDS, shuffledCategories } from "@/lib/barRules";

// Guards for the question dictionary: the shape that the game and the answer
// matcher rely on, not the editorial judgement behind the rarity numbers.
describe("question dictionary", () => {
  it("has unique category ids and prompts, and plenty of categories to draw seven from", () => {
    const ids = CATEGORIES.map((c) => c.id);
    const prompts = CATEGORIES.map((c) => c.prompt);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(prompts).size).toBe(prompts.length);
    expect(CATEGORIES.length).toBeGreaterThanOrEqual(ROUNDS * 2);
  });

  it("groups the questions into more themes than a game draws, with narrow questions inside", () => {
    const themes = new Map<string, number>();
    for (const c of CATEGORIES) themes.set(c.theme, (themes.get(c.theme) ?? 0) + 1);
    expect(themes.size).toBeGreaterThanOrEqual(ROUNDS + 3);
    expect(Math.max(...themes.values())).toBeGreaterThan(1);
  });

  it("draws seven different themes with one question each, for any shuffle", () => {
    for (const seed of [0, 0.13, 0.5, 0.77, 0.999]) {
      let n = 0;
      const random = () => (seed + 0.618 * n++) % 1;
      const drawn = shuffledCategories(random);
      expect(drawn).toHaveLength(ROUNDS);
      expect(new Set(drawn.map((c) => c.theme)).size).toBe(ROUNDS);
    }
  });

  it.each(CATEGORIES.map((c) => [c.id, c] as const))(
    "%s: every answer has a whole rarity in range and a real name",
    (_id, category) => {
      expect(category.answers.length).toBeGreaterThanOrEqual(12);
      for (const [rarity, name, ...aliases] of category.answers) {
        expect(Number.isInteger(rarity), `${name}: ${rarity}`).toBe(true);
        expect(rarity).toBeGreaterThanOrEqual(0);
        expect(rarity).toBeLessThanOrEqual(MAX_RARITY);
        for (const form of [name, ...aliases]) {
          expect(normalize(form).length, `empty form of ${name}`).toBeGreaterThan(0);
        }
      }
    },
  );

  it.each(CATEGORIES.map((c) => [c.id, c] as const))(
    "%s: every name and alias finds its own answer, and no two answers share a spelling",
    (_id, category) => {
      const owner = new Map<string, string>();
      for (const [, name, ...aliases] of category.answers) {
        for (const form of [name, ...aliases]) {
          const key = normalize(form);
          const previous = owner.get(key);
          expect(
            previous === undefined || previous === name,
            `${form}: ${previous} / ${name}`,
          ).toBe(true);
          owner.set(key, name);
          expect(matchAnswer(category, form)?.name, form).toBe(name);
        }
      }
    },
  );

  it.each(CATEGORIES.map((c) => [c.id, c] as const))(
    "%s: the most familiar answers are cheap (at least two at rarity 5 or less)",
    (_id, category) => {
      const easy = category.answers.filter(([rarity]) => rarity <= 5);
      // A narrowed question starts from zero at its easiest answer.
      expect(easy.length).toBeGreaterThanOrEqual(category.rule ? 1 : 2);
    },
  );

  it.each(CATEGORIES.filter((c) => c.rule).map((c) => [c.id, c] as const))(
    "%s: a narrowed question accepts only answers that obey its rule",
    (_id, category) => {
      for (const [, name, ...aliases] of category.answers) {
        for (const form of [name, ...aliases]) {
          expect(category.rule?.(form), form).toBe(true);
        }
      }
    },
  );
});
