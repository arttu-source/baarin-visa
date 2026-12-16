import { createFileRoute } from "@tanstack/react-router";
import { BarGame } from "@/components/bar/BarGame";

const title = "Lähiöbaarin tietovisa – Pub Viimeinen Pisara";
const description =
  "Astu lähiöbaariin, jossa baarimikko vaihtuu joka päivä. Seitsemän kysymystä: mitä harvinaisempi vastaus, sitä vahvempi juoma.";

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
  component: BarGame,
});
