import { createFileRoute } from "@tanstack/react-router";
import { Game } from "@/game/Game";

const title = "Lähiöbaarin tietovisa – Pub Viimeinen Pisara";
const description =
  "Seitsemän kysymystä lähiöbaarin tiskillä. Mitä harvinaisempi vastaus, sitä vahvempaa baarimikko kaataa.";

// WebGL cannot render on the server, so this route is client-only.
export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Game,
});
