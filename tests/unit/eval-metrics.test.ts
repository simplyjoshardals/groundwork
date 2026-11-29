import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { EVAL_METRICS } from "@/lib/landing/eval-metrics";

/** The slice of `answers-final.json` the strip is built from. */
interface FinalSummary {
  total: number;
  errors: number;
  answerableScored: number;
  factMatches: number;
  unanswerableScored: number;
  refusedUnanswerable: number;
}

function readFinal(): { meta: { label: string }; summary: FinalSummary } {
  const file = path.join(
    process.cwd(),
    "eval",
    "results",
    "answers-final.json",
  );
  return JSON.parse(readFileSync(file, "utf8")) as {
    meta: { label: string };
    summary: FinalSummary;
  };
}

describe("landing eval strip numbers", () => {
  const { meta, summary } = readFinal();

  it("come from the final run, and every question was observed", () => {
    expect(meta.label).toBe("final");
    expect(summary.errors).toBe(0);
  });

  it("match eval/results/answers-final.json", () => {
    expect(EVAL_METRICS).toEqual([
      { label: "Questions measured", value: String(summary.total) },
      {
        label: "Answers with every expected fact",
        value: `${summary.factMatches} of ${summary.answerableScored}`,
      },
      {
        label: "Unanswerable questions refused",
        value: `${summary.refusedUnanswerable} of ${summary.unanswerableScored}`,
      },
    ]);
  });
});
