import { useEffect, useState } from "react";
import type { Bartender } from "@/data/bartenders";
import {
  BAR_NAME,
  abvLabel,
  fi,
  promille,
  pureAlcoholCl,
  shareText,
  type RoundResult,
} from "@/lib/barRules";

function verdict(p: number): string {
  if (p < 0.2) return "Selvin päin kotiin. Harvinaista sekin.";
  if (p < 1) return "Hyvä pohja. Kotimatka sujuu omin jaloin.";
  if (p < 2) return "Nousuhumala. Karaokeen ei silti ole pakko mennä.";
  if (p < 3) return "Taksi on tilattu. Älä soita exälle.";
  return "Tietoa on, tasapainoa ei. Narikasta saa takin.";
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API blocked (e.g. inside an embedded frame): fall back to a selection copy.
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

export function Receipt(props: {
  results: RoundResult[];
  bartender: Bartender;
  onRestart: () => void;
}) {
  const { results, bartender, onRestart } = props;
  const [stamp, setStamp] = useState("");
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");
  useEffect(() => {
    setStamp(
      new Date().toLocaleString("fi-FI", {
        day: "numeric",
        month: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    );
  }, []);
  const total = results.reduce((sum, r) => sum + r.drink.price, 0);
  const p = promille(results);

  const copy = async () => {
    const url = window.location.origin + window.location.pathname;
    setCopied((await copyText(shareText(results, bartender.name, url))) ? "ok" : "fail");
  };

  return (
    <section className="absolute inset-0 overflow-y-auto bg-background/70 px-4 pb-14 pt-4 backdrop-blur-sm print:static print:overflow-visible print:bg-transparent print:p-0">
      <div className="mx-auto my-6 w-full max-w-sm print:my-0">
        <article
          className="receipt-paper px-6 py-7 font-mono text-[13px] leading-snug"
          aria-label="Kuitti"
        >
          <header className="text-center">
            <h1 className="text-xl font-semibold uppercase tracking-[0.25em]">Kuitti</h1>
            <p className="mt-1 uppercase">{BAR_NAME}</p>
            <p>Tiski 1 · Kassa 1</p>
            <p>{stamp || "\u00a0"}</p>
            <p data-testid="receipt-bartender">Teitä palveli: {bartender.name}</p>
          </header>
          <hr className="receipt-rule" />
          <ol className="space-y-3">
            {results.map((r, i) => (
              <li key={i}>
                <div className="flex justify-between gap-3">
                  <span className="min-w-0 truncate font-semibold">
                    {i + 1}. {r.drink.name} {r.drink.serving}
                  </span>
                  <span className="shrink-0 tabular-nums">{fi(r.drink.price, 2)} €</span>
                </div>
                <p className="truncate pl-4">
                  {r.category.short}: {r.match ? r.match.name : r.input || "(ei vastausta)"}
                </p>
                <p className="pl-4">
                  Harvinaisuus {r.match ? `${r.match.rarity} %` : "–"} · {abvLabel(r.drink.abv)} alk.
                </p>
              </li>
            ))}
          </ol>
          <hr className="receipt-rule" />
          <div className="flex justify-between text-base font-semibold">
            <span>Yhteensä</span>
            <span className="tabular-nums">{fi(total, 2)} €</span>
          </div>
          <div className="mt-1 flex justify-between">
            <span>Puhdasta alkoholia</span>
            <span className="tabular-nums" data-testid="receipt-alcohol">
              {fi(pureAlcoholCl(results), 1)} cl
            </span>
          </div>
          <div className="flex justify-between">
            <span>Arvioitu humalatila</span>
            <span className="tabular-nums" data-testid="receipt-promille">
              {fi(p, 2)} ‰
            </span>
          </div>
          <hr className="receipt-rule" />
          <p className="text-center">{verdict(p)}</p>
          <p className="mt-3 text-center">Kiitos käynnistä!</p>
          <p className="text-center">Tervetuloa uudelleen.</p>
          <p className="mt-3 text-center tracking-[0.4em]" aria-hidden>
            * * * * *
          </p>
        </article>
        <div className="mt-4 space-y-2 print:hidden">
          <button type="button" onClick={copy} className="hud-button w-full">
            Kopioi tulos
          </button>
          <p className="min-h-5 text-center text-sm text-foreground" role="status">
            {copied === "ok" ? "Tulos kopioitu leikepöydälle." : null}
            {copied === "fail" ? "Kopiointi ei onnistunut tällä laitteella." : null}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => window.print()} className="hud-button-ghost flex-1">
              Tulosta kuitti
            </button>
            <button type="button" onClick={onRestart} className="hud-button-ghost flex-1">
              Uusi ilta
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
