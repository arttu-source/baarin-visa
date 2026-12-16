import type { Bartender } from "@/data/bartenders";
import { GAME_SUBTITLE, GAME_TITLE } from "@/lib/barRules";

export function IntroOverlay({ bartender, onEnter }: { bartender: Bartender; onEnter: () => void }) {
  return (
    <section className="absolute inset-0 flex items-center justify-center bg-background/50 p-4 print:hidden">
      <div className="hud-card w-full max-w-md p-7 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">
          {GAME_SUBTITLE}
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
        <button type="button" onClick={onEnter} className="hud-button mt-6 w-full text-lg">
          Astu sisään baariin
        </button>
      </div>
    </section>
  );
}
