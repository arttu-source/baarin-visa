import { describe, expect, it } from "vitest";
import { CATEGORIES, type Category } from "@/data/questions";
import { formatReport, reportAll, reportCategory } from "@/lib/questionReport";

const sample: Category = {
  id: "esim",
  theme: "esim",
  prompt: "Esimerkki",
  short: "Esim",
  answers: [
    [0, "Kemi"],
    [3, "Lemi"],
    [40, "Mäyrä"],
    [41, "Myyrä"],
    [70, "Aino Aalto"],
    [71, "Alvar Aalto"],
  ],
};

describe("question report", () => {
  it("counts answers per rarity band and names the empty ones", () => {
    const report = reportCategory({ ...sample, surnames: true });
    expect(report.answers).toBe(6);
    expect(report.bands.reduce((a, b) => a + b, 0)).toBe(6);
    expect(report.emptyBands).toContain("14-21");
    expect(report.emptyBands).not.toContain("0-5");
  });

  it("flags answers that share a spelling or sit one letter apart", () => {
    const pairs = reportCategory({ ...sample, surnames: true }).clashes.map((c) => `${c.a}/${c.b}`);
    expect(pairs).toContain("Kemi/Lemi");
    expect(pairs).toContain("Mäyrä/Myyrä");
    expect(pairs).toContain("Aino Aalto/Alvar Aalto");
  });

  it("does not flag distinct answers when surnames are not accepted", () => {
    expect(reportCategory(sample).clashes.map((c) => `${c.a}/${c.b}`)).not.toContain(
      "Aino Aalto/Alvar Aalto",
    );
  });

  it("covers every real category and formats a table", () => {
    const reports = reportAll(CATEGORIES);
    expect(reports).toHaveLength(CATEGORIES.length);
    expect(formatReport(reports)).toContain("luokka");
  });

  it("keeps every category spread over several rarity bands", () => {
    for (const r of reportAll(CATEGORIES)) {
      expect(r.bands.filter((n) => n > 0).length, r.id).toBeGreaterThanOrEqual(4);
    }
  });
});
