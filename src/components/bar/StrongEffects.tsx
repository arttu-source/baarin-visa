import type { CSSProperties } from "react";

const PARTICLES = 14;

/** Warm flash and floating percent signs for a drink of 32 % or more. */
export function StrongEffects({ label }: { label: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden print:hidden" aria-hidden>
      <div className="strong-flash absolute inset-0" />
      {Array.from({ length: PARTICLES }, (_, i) => (
        <span
          key={i}
          className="percent-particle"
          style={
            {
              left: `${6 + ((i * 37) % 86)}%`,
              fontSize: `${1.1 + ((i * 7) % 5) * 0.35}rem`,
              animationDelay: `${0.75 + i * 0.08}s`,
              "--tilt": `${((i * 53) % 40) - 20}deg`,
            } as CSSProperties
          }
        >
          {i % 4 === 0 ? label : "%"}
        </span>
      ))}
    </div>
  );
}
