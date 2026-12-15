import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { PubScene } from "./scene/PubScene";
import type { Category } from "./sim/data";
import {
  ROUNDS,
  ROUND_SECONDS,
  abvLabel,
  fi,
  judge,
  promille,
  shuffledCategories,
  swayAmount,
  type RoundResult,
} from "./sim/rules";
import { Receipt } from "./ui/Receipt";

type Phase = "intro" | "asking" | "serving" | "receipt";

export const BAR_NAME = "Pub Viimeinen Pisara";

export function Game() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [categories, setCategories] = useState<Category[]>([]);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [answer, setAnswer] = useState("");
  const [remaining, setRemaining] = useState(ROUND_SECONDS);
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const answerRef = useRef("");
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const round = results.length;
  const category = categories[phase === "serving" ? round - 1 : round];
  const last = results[results.length - 1];
  const promilleNow = promille(results);

  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  const submit = useCallback(
    (timedOut: boolean) => {
      if (!category) return;
      const result = judge(category, answerRef.current, timedOut, Math.random());
      setResults((prev) => [...prev, result]);
      setPhase("serving");
    },
    [category],
  );

  // Countdown for the current question.
  useEffect(() => {
    if (phase !== "asking") return;
    const deadline = Date.now() + ROUND_SECONDS * 1000;
    setRemaining(ROUND_SECONDS);
    inputRef.current?.focus();
    const timer = window.setInterval(() => {
      const left = Math.max(0, (deadline - Date.now()) / 1000);
      setRemaining(left);
      if (left <= 0) {
        window.clearInterval(timer);
        submit(true);
      }
    }, 200);
    return () => window.clearInterval(timer);
  }, [phase, round, submit]);

  useEffect(() => {
    if (phase === "serving") nextRef.current?.focus();
  }, [phase]);

  const start = () => {
    setCategories(shuffledCategories(Math.random));
    setResults([]);
    setAnswer("");
    answerRef.current = "";
    setPhase("asking");
  };

  const next = () => {
    setAnswer("");
    answerRef.current = "";
    setPhase(results.length >= ROUNDS ? "receipt" : "asking");
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (phase === "asking") submit(false);
  };

  const onReady = useCallback(() => setReady(true), []);
  const seconds = Math.ceil(remaining);
  const urgent = remaining <= 5;

  return (
    <main
      className="fixed inset-0 overflow-hidden bg-background font-sans text-foreground"
      data-scene-ready={ready ? "" : undefined}
      data-phase={phase}
    >
      <div className="absolute inset-0 print:hidden">
        <PubScene
          serveId={results.length}
          drink={last ? last.drink.kind : null}
          drinkOnCounter={phase === "serving"}
          sway={swayAmount(promilleNow)}
          reducedMotion={reducedMotion}
          onReady={onReady}
        />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-vignette print:hidden" aria-hidden />

      {/* status bar */}
      {phase !== "intro" && phase !== "receipt" ? (
        <header className="absolute inset-x-0 top-0 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 p-4 text-sm print:hidden sm:p-6">
          <div className="min-w-0">
            <p className="truncate font-display text-base text-primary">{BAR_NAME}</p>
            <p className="font-mono text-xs text-muted-foreground">
              Kierros {Math.min(ROUNDS, phase === "serving" ? round : round + 1)}/{ROUNDS}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Humalatila
            </p>
            <p className="font-mono text-lg text-primary" data-testid="promille">
              {fi(promilleNow, 2)} ‰
            </p>
          </div>
        </header>
      ) : null}

      {phase === "intro" ? (
        <section className="absolute inset-0 flex items-center justify-center p-4">
          <div className="hud-card max-w-md p-7 text-center">
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted-foreground">
              {BAR_NAME}
            </p>
            <h1 className="mt-3 font-display text-4xl leading-tight text-primary">
              Lähiöbaarin tietovisa
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-foreground/85">
              Seitsemän kysymystä, 25 sekuntia per kysymys. Mitä harvinaisempi vastaus, sitä
              vahvempaa baarimikko kaataa. Tavallisella vastauksella saa vettä.
            </p>
            <button type="button" onClick={start} className="hud-button mt-6 w-full">
              Istu tiskille
            </button>
          </div>
        </section>
      ) : null}

      {phase === "asking" && category ? (
        <>
          <section className="absolute inset-x-0 top-20 flex justify-center px-4 print:hidden sm:top-8">
            <div className="hud-card w-full max-w-xl px-6 py-4 text-center">
              <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
                Baarimikko kysyy
              </p>
              <h2 className="mt-1 font-display text-2xl text-foreground sm:text-3xl">
                {category.prompt}
              </h2>
              <div className="mt-3 flex items-center gap-3">
                <div
                  className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
                  role="timer"
                  aria-label={`Aikaa jäljellä ${seconds} sekuntia`}
                >
                  <div
                    className={`h-full rounded-full transition-[width] duration-200 ease-linear ${urgent ? "bg-destructive" : "bg-primary"}`}
                    style={{ width: `${(remaining / ROUND_SECONDS) * 100}%` }}
                  />
                </div>
                <span
                  className={`w-14 shrink-0 whitespace-nowrap text-right font-mono text-lg tabular-nums ${urgent ? "text-destructive" : "text-primary"}`}
                >
                  {seconds} s
                </span>
              </div>
            </div>
          </section>
          <form
            onSubmit={onSubmit}
            className="absolute inset-x-0 bottom-0 flex justify-center p-4 print:hidden sm:p-8"
          >
            <div className="hud-card flex w-full max-w-xl gap-2 p-2">
              <input
                ref={inputRef}
                value={answer}
                onChange={(e) => {
                  setAnswer(e.target.value);
                  answerRef.current = e.target.value;
                }}
                aria-label="Vastauksesi"
                placeholder="Kirjoita vastaus…"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                maxLength={60}
                className="min-w-0 flex-1 rounded-md bg-transparent px-3 py-2 text-lg text-foreground placeholder:text-muted-foreground focus:outline-hidden"
              />
              <button type="submit" className="hud-button shrink-0">
                Vastaa
              </button>
            </div>
          </form>
        </>
      ) : null}

      {phase === "serving" && last ? (
        <section
          className="absolute inset-x-0 top-20 flex justify-center px-4 print:hidden lg:top-24 lg:justify-end lg:px-8"
          aria-live="polite"
        >
          <div className="hud-card w-full max-w-xl p-5 lg:max-w-sm">
            <p className="font-display text-xl italic leading-snug text-foreground">
              ”{last.comment}”
            </p>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
              – baarimikko
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4">
              <div>
                <p className="hud-label">Vastauksesi</p>
                <p className="truncate text-base">
                  {last.match ? last.match.name : last.input || "(ei vastausta)"}
                </p>
                <p className="mt-2 hud-label">Harvinaisuus</p>
                <p className="font-mono text-2xl text-primary" data-testid="rarity">
                  {last.match ? `${last.match.rarity} %` : "–"}
                </p>
              </div>
              <div>
                <p className="hud-label">Tiskille liukuu</p>
                <p className="truncate text-base">
                  {last.drink.name}, {last.drink.serving}
                </p>
                <p className="mt-2 hud-label">Vahvuus</p>
                <p className="font-mono text-2xl text-primary" data-testid="abv">
                  {abvLabel(last.drink.abv)}
                </p>
              </div>
            </div>
            <button ref={nextRef} type="button" onClick={next} className="hud-button mt-5 w-full">
              {results.length >= ROUNDS ? "Lasku, kiitos" : "Seuraava kierros"}
            </button>
          </div>
        </section>
      ) : null}

      {phase === "receipt" ? <Receipt results={results} onRestart={start} /> : null}
    </main>
  );
}
