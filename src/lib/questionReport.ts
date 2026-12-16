// Pure quality report over the question dictionary: no React, no three.js, no audio.
import type { Category } from "@/data/questions";
import { levenshtein, normalize } from "./answerEvaluator";

/** The rarity ladder documented in src/data/questions.ts: [first, last, label]. */
export const BANDS: [number, number, string][] = [
  [0, 5, "0-5"],
  [6, 13, "6-13"],
  [14, 21, "14-21"],
  [22, 29, "22-29"],
  [30, 37, "30-37"],
  [38, 44, "38-44"],
  [45, 51, "45-51"],
  [52, 59, "52-59"],
  [60, 80, "60-80"],
];

export interface Clash {
  a: string;
  b: string;
  distance: number;
}

export interface CategoryReport {
  id: string;
  answers: number;
  forms: number;
  /** Answers per rarity band, in BANDS order. */
  bands: number[];
  emptyBands: string[];
  /**
   * Different answers sharing a spelling (distance 0, e.g. a surname) or one letter apart.
   * An exact spelling always beats a fuzzy one, so only these can be picked wrongly.
   */
  clashes: Clash[];
}

const typoLimit = (length: number) => (length <= 3 ? 0 : length <= 6 ? 1 : 2);

export function reportCategory(category: Category): CategoryReport {
  const bands = BANDS.map(() => 0);
  let forms = 0;
  const entries: { name: string; keys: string[] }[] = [];
  for (const [rarity, name, ...aliases] of category.answers) {
    const index = BANDS.findIndex(([from, to]) => rarity >= from && rarity <= to);
    if (index >= 0) bands[index] = (bands[index] ?? 0) + 1;
    const all = [name, ...aliases];
    if (category.surnames) all.push(name.split(" ").pop() ?? name);
    forms += all.length;
    entries.push({ name, keys: all.map(normalize).filter(Boolean) });
  }
  const clashes: Clash[] = [];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const left = entries[i];
      const right = entries[j];
      if (!left || !right || left.name === right.name) continue;
      let worst = Infinity;
      for (const x of left.keys) {
        for (const y of right.keys) {
          const limit = typoLimit(Math.min(x.length, y.length));
          if (limit === 0 || Math.abs(x.length - y.length) > limit) continue;
          const distance = levenshtein(x, y);
          if (distance <= Math.min(limit, 1)) worst = Math.min(worst, distance);
        }
      }
      if (worst !== Infinity) clashes.push({ a: left.name, b: right.name, distance: worst });
    }
  }
  return {
    id: category.id,
    answers: category.answers.length,
    forms,
    bands,
    emptyBands: BANDS.filter((_, i) => bands[i] === 0).map(([, , label]) => label),
    clashes,
  };
}

export const reportAll = (categories: Category[]) => categories.map(reportCategory);

export function formatReport(reports: CategoryReport[]): string {
  const head = ["luokka".padEnd(18), "vast.".padStart(6), "muotoja".padStart(8)]
    .concat(BANDS.map(([, , label]) => label.padStart(6)))
    .join("");
  const lines = [head];
  for (const r of reports) {
    lines.push(
      [r.id.padEnd(18), String(r.answers).padStart(6), String(r.forms).padStart(8)]
        .concat(r.bands.map((n) => String(n).padStart(6)))
        .join(""),
    );
  }
  const thin = reports.filter((r) => r.emptyBands.length > 0);
  if (thin.length) {
    lines.push("", "Tyhjat harvinaisuusportaat:");
    for (const r of thin) lines.push(`  ${r.id}: ${r.emptyBands.join(", ")}`);
  }
  const clashing = reports.filter((r) => r.clashes.length > 0);
  if (clashing.length) {
    lines.push("", "Sekoittuvat vastaukset (sama kirjoitusasu tai yhden merkin ero):");
    for (const r of clashing) {
      for (const c of r.clashes) lines.push(`  ${r.id}: ${c.a} / ${c.b} (etäisyys ${c.distance})`);
    }
  }
  return lines.join("\n");
}
