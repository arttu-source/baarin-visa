// Pure game rules: no React, no three.js.
import { CATEGORIES, type Category } from "./data";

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
  price: number;
}

export const ROUNDS = 7;
export const ROUND_SECONDS = 25;
export const MAX_RARITY = 80;

interface Tier {
  min: number;
  kind: DrinkKind;
  name: string;
  abv: number;
  serving: string;
  price: number;
}

// Lowest rarity that earns each drink, strongest first.
const TIERS: Tier[] = [
  { min: 60, kind: "pirtu", name: "Pirtu", abv: 60, serving: "2 cl", price: 0 },
  { min: 52, kind: "koskenkorva", name: "Koskenkorva", abv: 38, serving: "4 cl", price: 6.9 },
  { min: 45, kind: "salmari", name: "Salmari", abv: 32, serving: "4 cl", price: 6.5 },
  { min: 38, kind: "minttuviina", name: "Minttuviina", abv: 21, serving: "4 cl", price: 5.9 },
  { min: 30, kind: "punaviini", name: "Punaviini", abv: 12, serving: "12 cl", price: 7.2 },
  { min: 22, kind: "lonkero", name: "Lonkero", abv: 5.5, serving: "0,33 l", price: 6.8 },
  { min: 14, kind: "keskiolut", name: "Keskiolut", abv: 4.7, serving: "0,5 l", price: 6.2 },
  { min: 6, kind: "kotikalja", name: "Kotikalja", abv: 2.2, serving: "0,3 l", price: 2.5 },
  { min: 0, kind: "vesi", name: "Vesi", abv: 0, serving: "lasi", price: 0 },
];

const WATER = TIERS[TIERS.length - 1] as Tier;

/** rarity null = wrong or missing answer. Pirtu's strength follows the rarity (60–80 %). */
export function drinkForRarity(rarity: number | null): Drink {
  const tier = rarity === null ? WATER : (TIERS.find((t) => rarity >= t.min) ?? WATER);
  const abv = tier.kind === "pirtu" ? Math.min(MAX_RARITY, Math.max(60, rarity ?? 60)) : tier.abv;
  return { kind: tier.kind, name: tier.name, abv, serving: tier.serving, price: tier.price };
}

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

export interface RoundResult {
  category: Category;
  input: string;
  match: Match | null;
  drink: Drink;
  comment: string;
  timedOut: boolean;
}

const COMMENTS: Record<DrinkKind | "wrong" | "silent", string[]> = {
  silent: [
    "Aika loppui. Täällä ei yleensä ole kenelläkään kiire, paitsi nyt.",
    "Hiljaisuus on hyve, mutta siitä saa vain vettä.",
    "Ei sanaakaan. Ihan kuin puhuisin vakioasiakkaalle.",
  ],
  wrong: [
    "Ei löydy listalta. Vettä saa hanasta ilmaiseksi.",
    "Tuolla vastauksella ei irtoa kuin kraanavettä.",
    "Jaa. Laitan tuohon lasin vettä ja ollaan hetki hiljaa.",
  ],
  vesi: [
    "Tuon tietää jokainen. Vettä.",
    "Noin tavallisella vastauksella saa noin tavallista juomaa.",
    "Oikein, mutta niin sanoi edellinenkin. Ja sitä edellinen.",
  ],
  kotikalja: [
    "Kotikaljaa. Mummosikin olisi keksinyt tuon.",
    "Melkein juoma, melkein vastaus.",
  ],
  keskiolut: [
    "Keskiolut keskinkertaisesta vastauksesta. Tasapuolista.",
    "Kolmosta. Ei mitään erikoista – niin kuin tämä baarikaan.",
  ],
  lonkero: [
    "Ihan kelpo vastaus. Saat harmaata tölkistä.",
    "Lonkero. Lasia ei kannata pyytää.",
  ],
  punaviini: [
    "Punaviiniä. Vuosikertaa on turha kysyä, se on hanapakkauksesta.",
    "Alkaa olla sivistynyttä. Tässä viiniä, yritä näyttää siltä.",
  ],
  minttuviina: [
    "Minttua. Hengitys raikastuu, pää ei.",
    "Hyvä vastaus. Tämä maistuu hammastahnalta ja katumukselta.",
  ],
  salmari: [
    "Salmari. Mustaa kuin marraskuu.",
    "Tuota ei moni keksi. Tässä jotain yhtä synkkää.",
  ],
  koskenkorva: [
    "Kossua. Raakana, niin kuin isät ennen.",
    "Kova vastaus, kirkas palkinto.",
  ],
  pirtu: [
    "Tuota ei ole täällä sanottu sitten vuoden -87. Pirtua tiskin alta.",
    "Nyt meni niin harvinaiseksi, että haen takahuoneesta kanisterin.",
    "Tätä ei ole listalla. Etkä sinä ole nähnyt mitään.",
  ],
};

export function judge(
  category: Category,
  input: string,
  timedOut: boolean,
  pick: number,
): RoundResult {
  const trimmed = input.trim();
  const match = matchAnswer(category, trimmed);
  const drink = drinkForRarity(match ? match.rarity : null);
  const pool = COMMENTS[match ? drink.kind : trimmed ? "wrong" : "silent"];
  const comment = pool[Math.floor(pick * pool.length) % pool.length] ?? "";
  return { category, input: trimmed, match, drink, comment, timedOut };
}

/** The bar's rough estimate: every 100 ABV points served is one promille. */
export function promille(results: RoundResult[]): number {
  return results.reduce((sum, r) => sum + r.drink.abv, 0) / 100;
}

/** 0 = sober, 1 = as wobbly as the camera gets. */
export function swayAmount(promilleNow: number): number {
  return Math.min(1, Math.max(0, promilleNow / 3));
}

export function shuffledCategories(random: () => number): Category[] {
  const list = [...CATEGORIES];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const a = list[i] as Category;
    list[i] = list[j] as Category;
    list[j] = a;
  }
  return list.slice(0, ROUNDS);
}

export const fi = (value: number, digits = 1) => value.toFixed(digits).replace(".", ",");
export const abvLabel = (abv: number) => `${Number.isInteger(abv) ? abv : fi(abv)} %`;
