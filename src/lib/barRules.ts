// Pure bar rules: no React, no three.js, no audio.
import type { Bartender, ReactionKey } from "@/data/bartenders";
import { CATEGORIES, type Category } from "@/data/questions";
import { evaluateAnswer, type AnswerEvaluator, type Match } from "./answerEvaluator";

export const BAR_NAME = "Promiljoona";
export const GAME_TITLE = "Promiljoona";
export const GAME_SUBTITLE = "Lähiöbaarin tietovisa";

export type DrinkKind =
  | "vesi"
  | "kotikalja"
  | "keskiolut"
  | "lonkero"
  | "punaviini"
  | "minttuviina"
  | "salmari"
  | "koskenkorva"
  | "pirtu";

export interface Drink {
  kind: DrinkKind;
  name: string;
  abv: number;
  serving: string;
  volumeCl: number;
  price: number;
}

export const ROUNDS = 7;
export const ROUND_SECONDS = 25;
export const MAX_RARITY = 80;
/** Drinks at or above this strength get the dramatic serve. */
export const STRONG_ABV = 32;

interface Tier extends Drink {
  min: number;
}

// Lowest rarity that earns each drink, strongest first.
const TIERS: Tier[] = [
  { min: 60, kind: "pirtu", name: "Pirtu", abv: 60, serving: "2 cl", volumeCl: 2, price: 0 },
  { min: 52, kind: "koskenkorva", name: "Koskenkorva", abv: 38, serving: "4 cl", volumeCl: 4, price: 6.9 },
  { min: 45, kind: "salmari", name: "Salmari", abv: 32, serving: "4 cl", volumeCl: 4, price: 6.5 },
  { min: 38, kind: "minttuviina", name: "Minttuviina", abv: 21, serving: "4 cl", volumeCl: 4, price: 5.9 },
  { min: 30, kind: "punaviini", name: "Punaviini", abv: 12, serving: "12 cl", volumeCl: 12, price: 7.2 },
  { min: 22, kind: "lonkero", name: "Lonkero", abv: 5.5, serving: "0,33 l", volumeCl: 33, price: 6.8 },
  { min: 14, kind: "keskiolut", name: "Keskiolut", abv: 4.7, serving: "0,5 l", volumeCl: 50, price: 6.2 },
  { min: 6, kind: "kotikalja", name: "Kotikalja", abv: 2.2, serving: "0,3 l", volumeCl: 30, price: 2.5 },
  { min: 0, kind: "vesi", name: "Vesi", abv: 0, serving: "lasi", volumeCl: 20, price: 0 },
];

const WATER = TIERS[TIERS.length - 1] as Tier;

/** rarity null = wrong or missing answer. Pirtu's strength follows the rarity (60–80 %). */
export function drinkForRarity(rarity: number | null): Drink {
  const tier = rarity === null ? WATER : (TIERS.find((t) => rarity >= t.min) ?? WATER);
  const abv = tier.kind === "pirtu" ? Math.min(MAX_RARITY, Math.max(60, rarity ?? 60)) : tier.abv;
  return {
    kind: tier.kind,
    name: tier.name,
    abv,
    serving: tier.serving,
    volumeCl: tier.volumeCl,
    price: tier.price,
  };
}

export const isStrong = (drink: Drink) => drink.abv >= STRONG_ABV;

/** How the glass lands on the counter: lighter drinks clink, strong ones slam. */
export type Landing = "clink" | "knock" | "slam";

export function landingFor(drink: Drink): Landing {
  if (isStrong(drink)) return "slam";
  return drink.kind === "vesi" || drink.kind === "kotikalja" || drink.kind === "keskiolut"
    ? "clink"
    : "knock";
}

/** Drinks that fizz quietly while they are drunk. */
export const isFizzy = (kind: DrinkKind) =>
  kind === "kotikalja" || kind === "keskiolut" || kind === "lonkero";

const REACTIONS: Record<DrinkKind, ReactionKey> = {
  vesi: "vesi",
  kotikalja: "mieto",
  keskiolut: "mieto",
  lonkero: "mieto",
  punaviini: "keski",
  minttuviina: "keski",
  salmari: "vahva",
  koskenkorva: "vahva",
  pirtu: "pirtu",
};

export interface RoundResult {
  category: Category;
  input: string;
  match: Match | null;
  drink: Drink;
  comment: string;
  timedOut: boolean;
}

/** A short verdict on how rare an accepted answer was (null = no accepted answer). */
export function rarityLabel(rarity: number | null): string {
  if (rarity === null) return "Ei kelvannut";
  if (rarity >= 60) return "Legendaarinen!";
  if (rarity >= 45) return "Todella harvinainen";
  if (rarity >= 30) return "Harvinainen";
  if (rarity >= 14) return "Melko tavallinen";
  return "Kaikkien tuntema";
}

/** An unrecognised answer given in time is turned away; the player may try again. */
export const isRefused = (result: RoundResult) => !result.timedOut && result.match === null;

export function refusalLine(bartender: Bartender, pick: number): string {
  const pool = bartender.lines.refuse;
  return pool[Math.floor(pick * pool.length) % pool.length] ?? "";
}

export async function judge(
  category: Category,
  input: string,
  timedOut: boolean,
  bartender: Bartender,
  pick: number,
  evaluate: AnswerEvaluator = evaluateAnswer,
): Promise<RoundResult> {
  const trimmed = input.trim();
  const evaluation = await evaluate(category, trimmed);
  const match =
    evaluation.matched !== null && evaluation.rarity !== null
      ? {
          name: evaluation.matched,
          rarity: Math.round(Math.min(MAX_RARITY, Math.max(0, evaluation.rarity))),
        }
      : null;
  const drink = drinkForRarity(match ? match.rarity : null);
  const key: ReactionKey = match ? REACTIONS[drink.kind] : trimmed ? "wrong" : "silent";
  const pool = bartender.lines[key];
  const comment = pool[Math.floor(pick * pool.length) % pool.length] ?? "";
  return { category, input: trimmed, match, drink, comment, timedOut };
}

/** The bar's rough estimate: every 100 ABV points served is one promille. */
export function promille(results: RoundResult[]): number {
  return results.reduce((sum, r) => sum + r.drink.abv, 0) / 100;
}

/** Centilitres of pure alcohol in everything served. */
export function pureAlcoholCl(results: RoundResult[]): number {
  return results.reduce((sum, r) => sum + (r.drink.volumeCl * r.drink.abv) / 100, 0);
}

/** 0 = sober, 1 = as wobbly as the camera gets. */
export function swayAmount(promilleNow: number): number {
  return Math.min(1, Math.max(0, promilleNow / 3));
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const a = list[i] as T;
    list[i] = list[j] as T;
    list[j] = a;
  }
  return list;
}

/** Seven different themes, and one of each theme's narrow questions. */
export function shuffledCategories(random: () => number): Category[] {
  const byTheme = new Map<string, Category[]>();
  for (const category of CATEGORIES) {
    byTheme.set(category.theme, [...(byTheme.get(category.theme) ?? []), category]);
  }
  return shuffle([...byTheme.values()], random)
    .slice(0, ROUNDS)
    .map((questions) => questions[Math.floor(random() * questions.length)] as Category);
}

export const fi = (value: number, digits = 1) => value.toFixed(digits).replace(".", ",");
export const abvLabel = (abv: number) => `${Number.isInteger(abv) ? abv : fi(abv)} %`;

const EMOJI: Record<DrinkKind, string> = {
  vesi: "💧",
  kotikalja: "🥤",
  keskiolut: "🍺",
  lonkero: "🥫",
  punaviini: "🍷",
  minttuviina: "🌿",
  salmari: "🖤",
  koskenkorva: "🥃",
  pirtu: "🔥",
};

/** The text behind "Kopioi tulos": one emoji per round, the totals and the link. */
export function shareText(results: RoundResult[], bartenderName: string, url: string): string {
  const strongest = results.reduce<Drink | null>(
    (best, r) => (!best || r.drink.abv > best.abv ? r.drink : best),
    null,
  );
  const totals = `Humalatila ${fi(promille(results), 2)} ‰`;
  return [
    `🍻 ${GAME_TITLE} – ${GAME_SUBTITLE}`,
    `Tiskin takana: ${bartenderName}`,
    results.map((r) => EMOJI[r.drink.kind]).join(""),
    strongest ? `${totals} · vahvin juoma: ${strongest.name} ${abvLabel(strongest.abv)}` : totals,
    url,
  ].join("\n");
}
