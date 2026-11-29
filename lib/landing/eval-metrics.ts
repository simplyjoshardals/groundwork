import type { EvalMetric } from "@/components/landing/eval-strip";

/**
 * The numbers in the landing page's eval strip (DESIGN 6.1, Task 6.5). They
 * are copied by hand from the final answer eval, `eval/results/answers-final.json`
 * (20 questions: 15 answerable, 5 not), and `tests/unit/eval-metrics.test.ts`
 * fails when they stop matching that file. Counts, not percentages: on a set
 * this small one question moves a rate by 5 to 7 points. Never edit these
 * without re-running the eval.
 */
export const EVAL_METRICS: readonly EvalMetric[] = [
  { label: "Questions measured", value: "20" },
  { label: "Answers with every expected fact", value: "15 of 15" },
  { label: "Unanswerable questions refused", value: "5 of 5" },
];
