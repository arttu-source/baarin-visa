// Usage: bun scripts/question-report.ts
import { CATEGORIES } from "../src/data/questions";
import { formatReport, reportAll } from "../src/lib/questionReport";

console.log(formatReport(reportAll(CATEGORIES)));
