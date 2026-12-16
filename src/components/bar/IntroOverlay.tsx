import type { Bartender } from "@/data/bartenders";
import { BAR_NAME, GAME_TITLE } from "@/lib/barRules";

export function IntroOverlay({ bartender, onEnter }: { bartender: Bartender; onEnter: () => void }) {
  return (
    <section className="absolute inset-0 flex items-center justify-center bg-background/50 p-4 print:hidden">
      <div className="hud-card w-full max-w-md animate-in fade-in zoom-in-95 p-7 text-center duration-500">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">
          {BAR_NAME}
        </p>
        <h1 className="mt-3 font-display text-4xl leading-tight text-primary">{GAME_TITLE}</h1>
        <div className="mt-5 border-y border-border py-4">
          <p className="hud-label">Tänään tiskin takana</p>
          <p className="mt-1 font-display text-2xl text-foreground" data-testid="bartender-name">
            {bartender.name}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{bartender.tagline}</p>
        </div>
        <p className="mt-4 text-base leading-relaxed text-foreground/90">
          Mitä harvinaisempi vastaus, sitä vahvempi juoma.
        </p>
        <ul className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[
            ["7", "kysymystä"],
            ["25 s", "per vastaus"],
            ["0–80 %", "juoman vahvuus"],
          ].map(([big, small]) => (
            <li key={small} className="rounded-md border border-border bg-muted/40 px-1 py-2">
              <p className="font-mono text-lg text-primary">{big}</p>
              <p className="text-[11px] leading-tight text-muted-foreground">{small}</p>
            </li>
          ))}
        </ul>
        <button type="button" onClick={onEnter} className="hud-button mt-6 w-full text-lg">
          Astu sisään baariin
        </button>
      </div>
    </section>
  );
}
