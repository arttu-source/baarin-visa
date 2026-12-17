// Answer scoring, isolated behind one async function so the built-in dictionary
// can later be replaced by a server-side AI judge without touching the game.
import type { Category } from "@/data/questions";

export interface Evaluation {
  /** Canonical name of the accepted answer, or null when the answer is wrong. */
  matched: string | null;
  /** 0 (obvious) to 80 (very rare); null when the answer is wrong. */
  rarity: number | null;
}

export type AnswerEvaluator = (category: Category, input: string) => Promise<Evaluation>;

/** Lowercase, fold Finnish/accented letters, drop everything but letters and digits. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[äå]/g, "a")
    .replace(/ö/g, "o")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur.push(Math.min((prev[j] ?? 0) + 1, (cur[j - 1] ?? 0) + 1, (prev[j - 1] ?? 0) + cost));
    }
    prev = cur;
  }
  return prev[b.length] ?? 0;
}

function allowedTypos(length: number): number {
  if (length <= 3) return 0;
  if (length <= 6) return 1;
  return 2;
}

export interface Match {
  name: string;
  rarity: number;
}

/** Dictionary lookup: case-insensitive, with a typo allowance that grows with length. */
export function matchAnswer(category: Category, input: string): Match | null {
  const key = normalize(input);
  if (!key) return null;
  const limit = allowedTypos(key.length);
  let best: (Match & { distance: number }) | null = null;
  for (const [rarity, name, ...aliases] of category.answers) {
    const names = [name, ...aliases];
    if (category.surnames) names.push(name.split(" ").pop() ?? name);
    for (const candidate of names) {
      const target = normalize(candidate);
      if (Math.abs(target.length - key.length) > limit) continue;
      const distance = levenshtein(key, target);
      if (distance > limit) continue;
      if (
        !best ||
        distance < best.distance ||
        (distance === best.distance && rarity < best.rarity)
      ) {
        best = { name, rarity, distance };
      }
    }
  }
  return best ? { name: best.name, rarity: best.rarity } : null;
}

/**
 * "Did you mean …?": the dictionary answer an unrecognised input is closest to, or null.
 * Deliberately strict (a few wrong letters, or a long unfinished start of the name), so
 * that typing nonsense can never be used to read the answers out of the dictionary.
 */
export function suggestAnswer(category: Category, input: string): string | null {
  const key = normalize(input);
  if (key.length < 4 || matchAnswer(category, input)) return null;
  const limit = Math.max(2, Math.floor(key.length * 0.34));
  let best: { name: string; distance: number } | null = null;
  for (const [, name, ...aliases] of category.answers) {
    const names = [name, ...aliases];
    if (category.surnames) names.push(name.split(" ").pop() ?? name);
    for (const candidate of names) {
      const target = normalize(candidate);
      let distance = levenshtein(key, target);
      // An unfinished name: "väinämö" for Väinämöinen.
      if (key.length >= 5 && target.length > key.length && target.startsWith(key)) distance = 1;
      if (distance > limit || (best && distance >= best.distance)) continue;
      best = { name, distance };
    }
  }
  return best ? best.name : null;
}

export const evaluateAnswer: AnswerEvaluator = (category, input) => {
  const match = matchAnswer(category, input);
  return Promise.resolve(
    match ? { matched: match.name, rarity: match.rarity } : { matched: null, rarity: null },
  );
};
