import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import { bartenderForDay } from "@/data/bartenders";
import { useVisualViewport } from "@/hooks/use-visual-viewport";
import type { Category } from "@/data/questions";
import { suggestAnswer } from "@/lib/answerEvaluator";
import { audio } from "@/lib/audioManager";
import {
  BAR_NAME,
  ROUNDS,
  ROUND_SECONDS,
  abvLabel,
  fi,
  isRefused,
  isStrong,
  judge,
  promille,
  rarityLabel,
  refusalLine,
  shuffledCategories,
  swayAmount,
  type RoundResult,
} from "@/lib/barRules";
import { IntroOverlay } from "./IntroOverlay";
import { PubScene } from "./PubScene";
import { Receipt } from "./Receipt";
import { StrongEffects } from "./StrongEffects";

type Phase = "intro" | "entering" | "greeting" | "asking" | "serving" | "receipt";

export function BarGame() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [day, setDay] = useState(() => new Date().getDay());
  const [categories, setCategories] = useState<Category[]>([]);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [answer, setAnswer] = useState("");
  const [remaining, setRemaining] = useState(ROUND_SECONDS);
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [refusal, setRefusal] = useState<{ text: string; n: number; suggestion: string | null } | null>(null);
  const answerRef = useRef("");
  const judging = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputCardRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const nextMobileRef = useRef<HTMLButtonElement>(null);
  const beginRef = useRef<HTMLButtonElement>(null);

  const viewport = useVisualViewport();
  const keyboard = viewport?.keyboard ?? false;
  const bartender = bartenderForDay(day);
  const round = results.length;
  const category = categories[phase === "serving" ? round - 1 : round];
  const last = results[results.length - 1];
  const promilleNow = promille(results);
  const sway = swayAmount(promilleNow);
  const strongServe = phase === "serving" && last !== undefined && isStrong(last.drink);

  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    void audio.preload();
    if (import.meta.env.DEV) (window as unknown as { __bar?: unknown }).__bar = { audio };
  }, []);

  const submit = useCallback(
    async (timedOut: boolean) => {
      if (!category || judging.current) return;
      judging.current = true;
      try {
        const result = await judge(category, answerRef.current, timedOut, bartender, Math.random());
        if (isRefused(result)) {
          // Nothing is served: the clock keeps running and the player tries again.
          setRefusal((prev) => ({
            text: refusalLine(bartender, Math.random()),
            n: (prev?.n ?? 0) + 1,
            suggestion: suggestAnswer(category, result.input),
          }));
          setAnswer("");
          answerRef.current = "";
          audio.refuse();
          if (!reducedMotion) {
            inputCardRef.current?.animate(
              [0, -9, 8, -6, 4, 0].map((x) => ({ transform: `translateX(${x}px)` })),
              { duration: 400, easing: "ease-in-out" },
            );
          }
          inputRef.current?.focus();
          return;
        }
        setRefusal(null);
        setResults((prev) => [...prev, result]);
        setPhase("serving");
        void audio.playVoice(`${bartender.day}_${result.drink.kind}`);
      } finally {
        judging.current = false;
      }
    },
    [category, bartender, reducedMotion],
  );

  // The countdown must not restart when `submit` changes (e.g. the bartender is switched),
  // so the timer reads the latest `submit` from a ref.
  const submitRef = useRef(submit);
  submitRef.current = submit;

  // Countdown for the current question.
  useEffect(() => {
    if (phase !== "asking") return;
    const deadline = Date.now() + ROUND_SECONDS * 1000;
    setRemaining(ROUND_SECONDS);
    setRefusal(null);
    inputRef.current?.focus();
    const timer = window.setInterval(() => {
      const left = Math.max(0, (deadline - Date.now()) / 1000);
      setRemaining(left);
      if (left <= 0) {
        window.clearInterval(timer);
        void submitRef.current(true);
      }
    }, 200);
    return () => window.clearInterval(timer);
  }, [phase, round]);

  useEffect(() => {
    if (phase === "serving") {
      // Only one of the two buttons is visible at a time.
      const visible = [nextRef.current, nextMobileRef.current].find((b) => b && b.offsetParent);
      visible?.focus();
    }
    if (phase === "greeting") beginRef.current?.focus();
  }, [phase]);

  const enter = () => {
    audio.start();
    void audio.playVoice("enter_bar");
    setPhase("entering");
  };

  const begin = () => {
    audio.start();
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

  /** "Did you mean …?": answer with the suggested dictionary entry. */
  const chooseSuggestion = (name: string) => {
    setAnswer(name);
    answerRef.current = name;
    if (phase === "asking") void submit(false);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (phase === "asking") void submit(false);
  };

  const toggleSound = () => {
    const on = !soundOn;
    setSoundOn(on);
    audio.setEnabled(on);
  };

  const onReady = useCallback(() => setReady(true), []);
  const onSeated = useCallback(() => setPhase((p) => (p === "entering" ? "greeting" : p)), []);
  const onSleigh = useCallback(() => audio.sleighBells(3.8), []);
  const onThud = useCallback((strong: boolean) => audio.land(strong ? "slam" : "clink"), []);
  const seconds = Math.ceil(remaining);
  const urgent = remaining <= 5;
  const woozy = sway > 0.05 && !reducedMotion;

  return (
    <main
      className="fixed inset-0 overflow-hidden bg-background font-sans text-foreground"
      data-scene-ready={ready ? "" : undefined}
      data-phase={phase}
      data-bartender={bartender.id}
      data-keyboard={keyboard ? "" : undefined}
      style={
        {
          "--drunk": String(sway),
          // Follow the visible area so the question stays on screen above the keyboard.
          ...(keyboard && viewport
            ? { top: viewport.top, bottom: "auto", height: viewport.height }
            : {}),
        } as CSSProperties
      }
    >
      <div
        className={`absolute inset-0 print:hidden ${woozy ? "drunk-blur" : ""}`}
        style={keyboard && viewport ? { bottom: "auto", height: viewport.fullHeight } : undefined}
      >
        <PubScene
          stage={phase === "intro" ? "door" : "inside"}
          look={bartender.look}
          serveId={results.length}
          drink={last ? last.drink.kind : null}
          drinkOnCounter={phase === "serving"}
          strong={strongServe}
          good={last?.match != null}
          rarity={last?.match?.rarity ?? 0}
          sway={sway}
          reducedMotion={reducedMotion}
          onReady={onReady}
          onSeated={onSeated}
          onThud={onThud}
          onSleigh={onSleigh}
        />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-vignette print:hidden" aria-hidden />
      {woozy ? (
        <div className="drunk-warm pointer-events-none absolute inset-0 print:hidden" aria-hidden />
      ) : null}
      {strongServe && last && !reducedMotion ? (
        <StrongEffects key={results.length} label={abvLabel(last.drink.abv)} />
      ) : null}

      {/* status bar */}
      {(phase === "asking" || phase === "serving") && !keyboard ? (
        <header className="absolute inset-x-0 top-0 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 p-4 text-sm print:hidden sm:p-6">
          <div className="min-w-0">
            <p className="truncate font-display text-base text-primary">{BAR_NAME}</p>
            <p className="font-mono text-xs text-muted-foreground">
              Kierros {Math.min(ROUNDS, phase === "serving" ? round : round + 1)}/{ROUNDS}
            </p>
            <div className="mt-1.5 flex gap-1.5" aria-hidden>
              {Array.from({ length: ROUNDS }, (_, i) => {
                const done = i < results.length;
                const current = i === (phase === "serving" ? round - 1 : round);
                return (
                  <span
                    key={i}
                    className={`h-1.5 w-5 rounded-full ${done ? "bg-primary" : "bg-muted"} ${current && !done ? "animate-pulse ring-1 ring-primary" : ""}`}
                  />
                );
              })}
            </div>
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

      {phase === "intro" ? <IntroOverlay bartender={bartender} onEnter={enter} /> : null}

      {phase === "entering" || phase === "greeting" ? (
        <section
          className="absolute inset-x-0 bottom-0 flex justify-center px-4 pb-14 pt-4 print:hidden"
          aria-live="polite"
        >
          <div className="hud-card w-full max-w-xl p-5">
            <p className="hud-label">{bartender.name}</p>
            <p
              className="mt-1 font-display text-xl italic leading-snug text-foreground"
              data-testid="greeting"
            >
              ”{bartender.greeting}”
            </p>
            {phase === "greeting" ? (
              <button ref={beginRef} type="button" onClick={begin} className="hud-button mt-4 w-full">
                Aloitetaan
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      {phase === "asking" && category ? (
        <>
          <section
            className={`absolute inset-x-0 flex justify-center px-4 print:hidden sm:top-8 ${keyboard ? "top-2" : "top-20"}`}
          >
            <div className="hud-card w-full max-w-xl px-5 py-3 text-center sm:px-6 sm:py-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
                {bartender.name} kysyy
              </p>
              <h2 className="mt-1 font-display text-xl leading-snug text-foreground sm:text-3xl">
                {category.prompt}
              </h2>
              {refusal ? (
                <div
                  key={refusal.n}
                  role="alert"
                  data-testid="refusal"
                  className="refusal-note mt-3 rounded-md border border-destructive/60 bg-destructive/15 px-3 py-2 text-foreground"
                >
                  <p className="font-display text-base italic">”{refusal.text}”</p>
                  {refusal.suggestion ? (
                    <button
                      type="button"
                      data-testid="suggestion"
                      onClick={() => chooseSuggestion(refusal.suggestion ?? "")}
                      className="mt-2 w-full rounded-md border border-primary/60 bg-primary/15 px-3 py-2 text-left text-sm text-foreground hover:bg-primary/25"
                    >
                      Tarkoititko <strong className="text-primary">{refusal.suggestion}</strong>?
                      <span className="ml-1 text-muted-foreground">Napauta vastataksesi.</span>
                    </button>
                  ) : null}
                </div>
              ) : null}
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
            className={`absolute inset-x-0 bottom-0 flex justify-center px-4 pt-4 print:hidden ${keyboard ? "pb-2" : "pb-14"}`}
          >
            <div ref={inputCardRef} className="hud-card flex w-full max-w-xl gap-2 p-2">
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
        <>
          {/* On a phone the card stays small and the button sits at the bottom, so the
              counter, the drink and the effects stay in view. */}
          <section
            className="absolute inset-x-0 top-20 flex justify-center px-3 print:hidden lg:top-24 lg:justify-end lg:px-8"
            aria-live="polite"
          >
            <div className="hud-card w-full max-w-xl animate-in fade-in slide-in-from-top-2 p-3.5 duration-300 sm:p-5 lg:max-w-sm">
              <p className="font-display text-base italic leading-snug text-foreground sm:text-xl">
                ”{last.comment}”
              </p>
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground sm:mt-1 sm:text-[11px]">
                – {bartender.name}
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-border pt-2.5 sm:mt-4 sm:gap-3 sm:pt-4">
                <div className="min-w-0">
                  <p className="hud-label">Vastauksesi</p>
                  <p className="truncate text-sm sm:text-base">
                    {last.match ? last.match.name : last.input || "(ei vastausta)"}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="hud-label">Tiskille liukuu</p>
                  <p className="truncate text-sm sm:text-base">
                    {last.drink.name}, {last.drink.serving}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="hud-label">Harvinaisuus</p>
                  <p className="font-mono text-xl text-primary sm:text-2xl" data-testid="rarity">
                    {last.match ? `${last.match.rarity} %` : "–"}
                  </p>
                  <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-700"
                      style={{ width: `${Math.min(100, ((last.match?.rarity ?? 0) / 80) * 100)}%` }}
                    />
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {last.match ? rarityLabel(last.match.rarity) : "Aika loppui"}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="hud-label">Vahvuus</p>
                  <p className="font-mono text-xl text-primary sm:text-2xl" data-testid="abv">
                    {abvLabel(last.drink.abv)}
                  </p>
                </div>
              </div>
              <button
                ref={nextRef}
                type="button"
                onClick={next}
                className="hud-button mt-4 hidden w-full lg:block"
              >
                {results.length >= ROUNDS ? "Lasku, kiitos" : "Seuraava kierros"}
              </button>
            </div>
          </section>
          <div className="absolute inset-x-0 bottom-0 flex justify-center px-4 pb-14 print:hidden lg:hidden">
            <button
              ref={nextMobileRef}
              type="button"
              onClick={next}
              className="hud-button w-full max-w-xl shadow-lg"
            >
              {results.length >= ROUNDS ? "Lasku, kiitos" : "Seuraava kierros"}
            </button>
          </div>
        </>
      ) : null}

      {phase === "receipt" ? (
        <Receipt results={results} bartender={bartender} onRestart={begin} />
      ) : null}

      <div
        className={`absolute bottom-2 left-2 z-20 flex gap-2 print:hidden ${keyboard ? "hidden" : ""}`}
      >
        <button type="button" onClick={toggleSound} aria-pressed={soundOn} className="hud-chip">
          {soundOn ? "Äänet päällä" : "Äänet pois"}
        </button>
        {phase !== "receipt" ? (
          <button type="button" onClick={() => setDay((d) => (d + 1) % 7)} className="hud-chip">
            Vaihda hahmoa
          </button>
        ) : null}
      </div>
    </main>
  );
}
