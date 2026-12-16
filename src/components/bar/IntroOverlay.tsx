import type { Bartender } from "@/data/bartenders";
import { GAME_SUBTITLE, GAME_TITLE, MAX_RARITY, ROUNDS, ROUND_SECONDS } from "@/lib/barRules";

const RULES = [
  "Vastaa ajassa: mitä harvinaisempi vastaus, sitä vahvempi juoma.",
  "Tuntematonta vastausta baarimikko ei tarjoa. Yritä uudelleen, kello käy.",
  "Jos aika loppuu, tiskille tulee vettä. Lopuksi saat kuitin.",
];

const FACTS: [string, string][] = [
  [String(ROUNDS), "kysymystä"],
  [`${ROUND_SECONDS} s`, "per kysymys"],
  [`0–${MAX_RARITY} %`, "juoman vahvuus"],
];

export function IntroOverlay({ bartender, onEnter }: { bartender: Bartender; onEnter: () => void }) {
  return (
    <section className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-background/50 p-4 print:hidden">
      <div className="hud-card max-h-full w-full max-w-md animate-in fade-in zoom-in-95 overflow-y-auto p-6 text-center duration-500 sm:p-7">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">
          {GAME_SUBTITLE}
        </p>
        <h1 className="mt-3 font-display text-5xl leading-tight text-primary">
          {GAME_TITLE}
          <span className="ml-1 align-super font-mono text-lg text-primary/60" aria-hidden>
            ‰
          </span>
        </h1>
        <div className="mt-5 border-y border-border py-4">
          <p className="hud-label">Tänään tiskin takana</p>
          <p className="mt-1 font-display text-2xl text-foreground" data-testid="bartender-name">
            {bartender.name}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{bartender.tagline}</p>
        </div>
        <ul className="mt-4 grid grid-cols-3 gap-2 text-center">
          {FACTS.map(([big, small]) => (
            <li key={small} className="rounded-md border border-border bg-muted/40 px-1 py-2">
              <p className="font-mono text-lg text-primary">{big}</p>
              <p className="text-[11px] leading-tight text-muted-foreground">{small}</p>
            </li>
          ))}
        </ul>
        <ol className="mt-4 space-y-1.5 text-left text-sm leading-snug text-foreground/85">
          {RULES.map((rule, i) => (
            <li key={rule} className="flex gap-2">
              <span className="font-mono text-primary">{i + 1}.</span>
              {rule}
            </li>
          ))}
        </ol>
        <button type="button" onClick={onEnter} className="hud-button mt-6 w-full text-lg">
          Astu sisään baariin
        </button>
      </div>
    </section>
  );
}
