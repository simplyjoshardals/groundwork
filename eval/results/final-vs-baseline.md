# Final eval run vs baseline (Task 6.5)

The final run reproduces the baseline exactly. Nothing in the retrieval or answer configuration was tuned between the two, and the measured quality did not move while the application around it changed a lot. This note says what was compared, what that does and does not show, and the one number that needs a careful reading.

Files: `retrieval-baseline.*` and `answers-baseline.*` (2026-11-04 and 2026-11-06), `retrieval-final.*` and `answers-final.*` (2026-11-29), `threshold-baseline.md`. The determinism check `retrieval-run2.*` is a second run of the baseline.

## Results

| Metric                                                                | Baseline                 | Final                    |
| --------------------------------------------------------------------- | ------------------------ | ------------------------ |
| Retrieval hit@6 (answerable questions with an expected page in k=6)   | 15/15                    | 15/15                    |
| Fact-match (answer contains every expected fact)                      | 15/15                    | 15/15                    |
| Citation correctness (at least one cited passage on an expected page) | 15/15                    | 15/15                    |
| Every citation correct                                                | 8/15                     | 8/15                     |
| Refusal recall (unanswerable questions refused)                       | 5/5 (gate #1: 1, #2: 4)  | 5/5 (gate #1: 1, #2: 4)  |
| Refusal precision                                                     | 5/5                      | 5/5                      |
| False refusals of answerable questions                                | 0                        | 0                        |
| Prompt injection                                                      | 1/1                      | 1/1                      |
| Top-1 similarity, answerable (min / mean / max)                       | 0.6705 / 0.7364 / 0.8198 | 0.6705 / 0.7364 / 0.8198 |
| Top-1 similarity, unanswerable (min / mean / max)                     | 0.6282 / 0.6804 / 0.7142 | 0.6282 / 0.6804 / 0.7142 |
| Retrieval results hash                                                | `b0ea0d79002174ed`       | `b0ea0d79002174ed`       |

All 20 questions have the same outcome flags in both answer runs (answered or refused, hit, facts, citations). The generated answer text is not compared: the model is not deterministic.

## What changed between baseline and final

| Setting                     | Baseline                | Final                   | Evidence                                                                         |
| --------------------------- | ----------------------- | ----------------------- | -------------------------------------------------------------------------------- |
| Embedding model             | `gemini-embedding-2`    | `gemini-embedding-2`    | result metadata                                                                  |
| Answer model                | `gemini-3.5-flash-lite` | `gemini-3.5-flash-lite` | result metadata                                                                  |
| Top-k                       | 6                       | 6                       | result metadata                                                                  |
| Refusal threshold (gate #1) | 0.65                    | 0.65                    | result metadata                                                                  |
| Chunking and ranking        | -                       | unchanged               | the retrieval hash is identical: same pages in the same order, same similarities |
| Prompt and refusal gate #2  | -                       | no change recorded      | no prompt change after the baseline in `docs/decisions.md`; outcomes identical   |

So the final run is a regression check, not a tuning result. After the baseline the application gained usage limits, LLM failover, CAPTCHA, structured logging, the whole UI layer and the single-document scope. None of that is exercised by the eval (it calls retrieval and the answer stream directly, not the HTTP route, and uses the Gemini provider only), and none of it moved a measured number.

## The improvement the baseline files do support

The threshold analysis (`threshold-baseline.md`) found that no similarity threshold separates answerable from unanswerable questions: the two score ranges overlap (0.6705 to 0.7142) and the AUC is 0.853. At the configured 0.65, gate #1 alone refuses 1 of 5 unanswerable questions with no false refusals. Adding the model-side gate #2 (a prompt that makes the model say it cannot answer, checked before any text is shown) brings refusal recall to 5 of 5 on the same questions (gate #1: 1, gate #2: 4), still with no false refusals. That is the measured step from the baseline analysis to the full pipeline: one refusal gate catches 1 of 5, two catch 5 of 5.

## One number to read carefully: every citation correct, 8/15

Every answered question cites at least one passage on an expected page of the handbook (15/15). In the other 7 answers (Q01, Q02, Q09, Q10, Q11, Q12, Q13) the answer also cites a passage from the FAQ, which restates handbook facts. The eval counts FAQ passages as never correct by design, so those answers fail the stricter "every citation correct" check. The eval does not check whether the FAQ passage supports the claim next to its marker. Read it as "the answer also leans on the FAQ in 7 of 15 cases", not as "7 wrong citations" and not as "all citations verified".

## What this does not show

- 20 questions over one synthetic handbook (plus one memo for the injection case). One question moves a rate by 5 to 7 points, and the set is already at 100% on the main metrics, so it cannot show improvement and would only show a large regression.
- Each question ran once; the model is not deterministic. The injection case is one question and one run.
- Fact-match is string matching, so a correct paraphrase can count as a miss (none did here).
- Scanned PDFs, languages other than English and the failover provider are outside the dataset.

## Reproduce

Local stack running, the public samples seeded, anonymous sign-ins enabled and a Gemini key in `.env.local`:

```
yarn seed:samples
yarn eval --label final
yarn eval:answers --label final
```

The retrieval hash should equal `b0ea0d79002174ed` while the samples, chunking and embedding model are unchanged.
