# Document Q&A: Build Plan

Companion to `REQUIREMENTS.md`, `ARCHITECTURE.md`, `DATA_MODEL.md`, and `DESIGN.md`. Tick boxes as you go. Section references like "DATA_MODEL §2.3" point to those files so nothing is duplicated here.

**Your profile, as I'm planning for it:** comfortable with Next.js, TypeScript, Tailwind, and Supabase basics. Likely new or shaky: pgvector and RAG retrieval, SSE streaming through Vercel, PDF.js text layers, deep RLS and column-level grants, storage policies, anonymous auth, and Playwright. The plan puts the unfamiliar things **first** and the familiar CRUD and UI work **later**.

---

## How to Use This Plan

- [ ] Create a `docs/decisions.md` file. Every time a spike or gate changes the design, add one dated line. It becomes README material later.
- [ ] One git branch per slice (`slice-1-ask-sample`), merged to `main` only when the slice passes the Definition of Done (section 4). Tag each merge `slice-N`.
- [ ] **Timebox rule:** if a task passes **2× its estimate**, stop. Split it, cut it, or write down what's blocking you. Don't grind silently.
- [ ] **Spike rule:** spikes are throwaway code under `/spikes`. Their only output is a written finding in `docs/spikes/`.
- [ ] **Visibility rule:** the deployed URL stays private (don't put it on your CV or social media) until **Milestone M5**. Before that, limits and CAPTCHA aren't in place.
- [ ] **Migration naming:** `supabase migration new <name>` creates timestamped files, and the order they're applied is timestamp order. The `0005`-`0008` numbers in `DATA_MODEL.md` are labels only. In this plan, `0006` lands in Slice 4, `0007` in Slice 3, and `0005`/`0008` in Slice 5. None of them depend on each other out of order.
- [ ] **Slice 0 is the one deliberate exception** to "every slice is usable end to end". It is risk reduction: its deliverables are decisions, spike findings, and a deployed skeleton.

### Progress tracker

- [x] **Slice 0:** Foundations and de-risking spikes (~20 h)
- [x] **Slice 1:** Ask the sample documents (walking skeleton) (~28 h)
- [x] **Slice 2:** Honest answers and the eval (~18 h)
- [x] **Slice 3:** Verify a citation: PDF viewer with highlight (~17 h)
- [x] **Slice 4:** Your own documents: sign-up, upload, ingest, delete (~26 h)
- [x] **Slice 5:** Public-ready: limits, CAPTCHA, fallback, hardening (~24 h)
- [x] **UI slices U0 to U6:** Frontend redesign: tokens, landing, workspace, ask, viewer, documents, polish (~41 h, rough)
- [x] **Slice 6:** Ship: accessibility, polish, README, demo (~23 h). The demo video (6.7) was dropped and the cold test (6.10) skipped, both by the owner.

---

## 1. Vertical Slices (what each one delivers)

| Slice | A user can now...                                                                                                                                                         | Layers touched                                                                                       |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **0** | (nothing yet) You know provider access works from Nigeria, PDF extraction runs on Vercel, streaming isn't buffered, and highlighting is feasible. A skeleton is deployed. | Repo, CI, hosting, spikes                                                                            |
| **1** | Click "Try demo", ask a question about a pre-loaded sample document, and watch a streamed answer appear with a list of source passages (document and page).               | UI, anonymous auth, retrieval, LLM streaming, DB schema + RLS, ingestion pipeline (via admin script) |
| **2** | Get "I couldn't find that in your documents" when the answer isn't there, see validated citation chips, and you can measure all of this with an eval script.              | Refusal gates, prompt hardening, citation validation, eval harness                                   |
| **3** | Click a citation and see the PDF open at the right page with the passage highlighted (or the exact passage shown beside the page if highlighting can't be trusted).       | Viewer UI, storage policies, signed URLs, chunk fetch                                                |
| **4** | Sign up, upload a PDF/txt/md, watch it process, ask questions about it, and delete it. Errors like scanned PDFs are explained clearly.                                    | Auth UI, upload, ingest API, status polling, delete + outbox, Playwright E2E                         |
| **5** | The app survives strangers: per-user and global limits, CAPTCHA on demo, provider failover, cleanup jobs, and a tested security boundary.                                 | Usage functions, CAPTCHA, failover, cron, load and security tests                                    |
| **U0-U6** | See a designed, consistent, accessible UI: landing page, workspace, streamed answers with citations, the viewer, and the document shelf, in light and dark. | Design tokens, components, pages and layout; one visible-documents query |
| **6** | A recruiter has a polished experience, and you have a README with eval numbers, a diagram, and the live demo.                                                                | Accessibility, UX polish, docs                                                                       |

---

## 2. Tasks

Each task has an ID, estimate, dependencies, what to build, and acceptance criteria as checkboxes. Estimates are focused hours for one person who knows the stack but not the RAG-specific parts.

### Slice 0: Foundations and De-risking Spikes (~20 h)

**Goal:** Remove the biggest unknowns while changes are cheap. **Gate:** do not write migrations (Slice 1) until task 0.5 has decided the embedding model and dimension.

- [x] **0.1 Repo and tooling** · 1.5 h · deps: none
  - **Build:** Next.js App Router + TypeScript (strict) + Tailwind. ESLint, Prettier, Vitest. Folder skeleton from `ARCHITECTURE.md` §7. Scripts: `lint`, `typecheck`, `test`, `build`.
  - **Done when:**
    - [x] `npm run lint && npm run typecheck && npm test && npm run build` all pass.
    - [x] `.gitignore` covers `.env*` (except `.env.example`).
    - [x] README stub states the one-line pitch.

- [x] **0.2 Supabase local and hosted** · 2 h · deps: none
  - **Build:** `supabase init`, `supabase start` (needs Docker), create the hosted free project, link it. Create `.env.example` with placeholders and `.env.local` with real values.
  - **Done when:**
    - [x] Local Studio opens and `supabase status` shows healthy.
    - [x] Hosted project exists and `supabase link` succeeds.
    - [x] GitHub secret scanning is enabled on the repo.
    - [x] Anonymous sign-ins enabled in **local config** (`supabase/config.toml`) and in the hosted dashboard.

- [x] **0.3 Vercel skeleton deploy and secret hygiene** · 1 h · deps: 0.1
  - **Build:** Connect the repo to Vercel, add env vars (server-only vs `NEXT_PUBLIC_`), deploy.
  - **Done when:**
    - [x] Deployed URL loads.
    - [x] Searching the built client bundle (`.next/static`) for your service-role key and provider keys finds nothing.
    - [x] Preview deployments appear for pull requests.

- [x] **0.4 CI** · 1.5 h · deps: 0.1
  - **Build:** GitHub Actions: install, lint, typecheck, unit tests, build.
  - **Done when:**
    - [x] A pushed branch shows a green check; a deliberately broken test turns it red (then revert).

- [x] **0.5 ⚠ SPIKE: AI provider access and limits** · 3 h · deps: none · **riskiest task in the plan**
  - **Build:** Throwaway scripts (and a temporary `/api/spike` route) that: get a free embeddings key and an LLM key **without a card from Nigeria**; embed ~100 text chunks in batches; stream one LLM answer; do the same from the **deployed** Vercel route; repeat the LLM call with Groq as a second provider. Check whether the embedding model can output **768 dimensions** (DATA_MODEL §0).
  - **Done when:**
    - [x] `docs/spikes/provider.md` records: models chosen (exact IDs), embedding dimension, observed rate limits (read them from your own AI Studio console), latency numbers, behavior on HTTP 429, and the free-tier data-use and region terms you read. (Qualification: 3 x 429 were observed in an unpaced run and none when paced, but exact 429 response metadata — headers/body, `Retry-After`/`retryDelay`, quota named — was not captured and no deliberate test was done; see provider.md section 5.7. Card requirement and Groq training use remain unconfirmed.)
    - [x] Embedding 100 chunks completes without manual retries, or you've written down the batch size and delay that makes it work. (Batch 10, 10 s delay: 100/100, 0 retries, 0 x 429, for both embedding models; provider.md sections 5.1 and 5.6.)
    - [x] **Decision recorded in `docs/decisions.md`:** embedding model and dimension (this fixes `vector(768)` or changes it). (`gemini-embedding-2`, 768; `vector(768)` stays.)
    - [x] If signup from Nigeria failed for the primary provider, you have a working alternative (e.g. Cloudflare Workers AI or Jina for embeddings) before moving on. (Not triggered: signup succeeded for both providers.)

- [x] **0.6 ⚠ SPIKE: PDF text extraction on Vercel** · 3 h · deps: 0.3
  - **Build:** Try one pure-JS extractor in a deployed route using 3 PDFs (single column, two column, one with a table) plus one scanned/image-only PDF and one encrypted PDF.
  - **Done when:**
    - [x] `docs/spikes/pdf.md` records the chosen library and version, per-page output quality on each PDF, and runtime on Vercel (cold start and duration for a 30-page file). (Qualification: the cold start is one sample taken on the 10-page file and the 30-page runs were warm only; see `docs/spikes/pdf.md` sections 6.2 to 6.4.)
    - [x] A characters-per-page threshold reliably flags the scanned PDF and does not flag the text PDFs.
    - [x] Encrypted and corrupt files produce a catchable error, not a crash.

- [x] **0.7 ⚠ SPIKE: citation highlighting feasibility** · 3 h (timebox 4 h) · deps: 0.6
  - **Build:** A client-only page using `react-pdf`. Load a local PDF, jump to page N, take a known passage, normalize both sides, and try to find it in the rendered text layer.
  - **Done when:**
    - [x] `docs/spikes/highlight.md` records the success rate on the 3 test PDFs (how many of ~5 known passages each highlighted correctly).
    - [x] It works in a **production build** (`next build && next start`), not only in dev. The PDF.js worker setup is the usual snag.
    - [x] **Gate:** if direct highlighting succeeds on fewer than about 40% of single-column passages, the design becomes "page jump + passage panel first, highlight as a bonus". Record that decision.

- [x] **0.8 SPIKE: streaming through Vercel** · 1.5 h · deps: 0.3
  - **Build:** A route that emits an event every 300 ms for 5 seconds, plus a client that renders them as they arrive.
  - **Done when:**
    - [x] On the **deployed** URL, events appear incrementally rather than all at once at the end.
    - [x] You've confirmed the function's max duration from Vercel's current docs and set it explicitly in the route. (Sources I found disagree on the Hobby limit, so verify.)

- [x] **0.9 Sample documents** · 3 h · deps: none
  - **Build:** Create two documents **you own** (synthetic, so you control every fact): a ~10-page text-based PDF (e.g. a fictional company policy handbook with distinct, checkable facts on specific pages) and a short Markdown FAQ. Keep a `facts.md` listing each fact and its page.
  - **Done when:**
    - [x] The PDF has selectable text, ≤ 30 pages, ≤ 5 MB.
    - [x] `facts.md` lists at least 25 facts with page numbers (you'll mine this for eval questions in Slice 2).
    - [x] At least 3 facts span two adjacent paragraphs, and at least 2 pages contain a table or list (to stress chunking).

**Slice 0 done:** [x] Global DoD (section 4) (applied as recorded in `docs/decisions.md`, 2026-12-01) · [x] Both Slice 0 decision gates recorded in `docs/decisions.md`

---

### Slice 1: Ask the Sample Documents (walking skeleton) (~28 h)

**Goal:** The smallest working version of the core feature, end to end, **deployed**: demo click → question → streamed grounded answer → source list.

- [x] **1.1 Migrations 0001-0004 and generated types** · 3 h · deps: 0.2, 0.5
  - **Build:** Apply DATA_MODEL §2.1-§2.4 plus the policy blocks tagged 0002/0003/0004 in §3.2. Set the vector dimension from task 0.5. Generate TypeScript types.
  - **Done when:**
    - [x] `supabase db reset` runs clean from zero.
    - [x] `supabase gen types typescript --local` output is committed to `types/`.
    - [x] You can explain, in one sentence each, why `owner_id` is nullable and why `match_chunks` is `SECURITY INVOKER`.

- [x] **1.2 Dev seed and SQL security tests (subset)** · 3 h · deps: 1.1
  - **Build:** Add `supabase/seed.sql` (DATA_MODEL §6.2) and the tests T01-T11 and T17 from `supabase/tests/security.sql` (DATA_MODEL §7.1). Skip tests whose functions don't exist yet.
  - **Done when:**
    - [x] The script runs under `psql -v ON_ERROR_STOP=1` and ends with `ROLLBACK` with zero assertion failures.
    - [x] You deliberately weaken one policy (e.g. `using (true)`), see a test fail, then restore it.

- [x] **1.3 Provider interfaces and Gemini adapters** · 3 h · deps: 0.5
  - **Build:** `EmbeddingProvider` (`embed(texts[]) → vectors`) and `LlmProvider` (`stream(messages) → async iterator`) in `lib/providers/`, plus the adapters from your spike. Normalize errors into `RateLimitError`, `ProviderUnavailableError`, `BadRequestError`. Keys read only from server env.
  - **Done when:**
    - [x] Unit tests with mocked `fetch` cover success, 429, 5xx, and malformed responses. (`yarn lint`, `yarn typecheck` and `yarn test` pass locally, as reported by the project owner; tests are in `tests/unit/providers-*.test.ts`. The 429 and 5xx cases use mocked responses in Google's documented error format, not a captured real response.)
    - [x] A smoke script returns a vector of exactly the expected length and a streamed answer. (`yarn provider:smoke` against the real Gemini API: 768-dimension, all-finite vectors for a document and a query, and a streamed answer with a `stop` finish event; one run, reported by the project owner.)
    - [x] Importing the provider module from a client component fails the build (`server-only`). (A temporary `"use client"` page importing `@/lib/providers` failed `yarn build` with the `server-only` error; the page was then deleted and `yarn build` passed. Reported by the project owner.)

- [x] **1.4 Chunker** · 2.5 h · deps: none
  - **Build:** Pure function: `pages[] → chunks[]` (page-bounded, paragraph-aware, small overlap, offsets into normalized page text, virtual pages for txt/md). Put the normalization function in one place and give it a version number (`pipeline_version`).
  - **Done when:**
    - [x] Vitest cases: never crosses a page boundary; `text.slice(char_start, char_end)` equals the chunk content; empty pages skipped; oversized paragraphs split; chunk size within limits; deterministic output. (`tests/unit/chunking-chunk-pages.test.ts`, `chunking-normalize.test.ts` and `chunking-paginate.test.ts`, 82 test blocks in total, including a generated-input invariants test and the 4000-character `chunks.content` ceiling. Marked done by the project owner; the full unit suite also passed in Claude's sandbox, where the only failing file was `sample-docs.test.ts` because its seed PDF was missing from the repository snapshot. The defaults of 1200 characters per chunk and 150 overlap are provisional until the Slice 2 eval.)

- [x] **1.5 Extraction module** · 2 h · deps: 0.6
  - **Build:** `extractPages(buffer, mimeType) → pages[]` using the library from the spike, including magic-byte sniffing, page-count enforcement (> 30 throws), and scanned-PDF detection.
  - **Done when:**
    - [x] Unit tests with fixture files: normal PDF, scanned PDF (throws `ScannedPdfError`), 31-page PDF (`TooManyPagesError`), corrupt file, `.exe` renamed `.pdf` (rejected by sniffing), txt and md. (`tests/unit/pdf-extract.test.ts`, 45 tests, also covering blank pages, encrypted PDFs, empty and invalid input, unsupported MIME types, the 30/31 boundary for virtual text pages, and PDF.js cleanup on success and failure. Fixtures were copied from `spikes/pdf/fixtures/` into `tests/fixtures/pdf/`; the 31-page PDF is built inside the test. Lint, typecheck and unit tests pass locally, as reported by the project owner. The scanned-PDF threshold is provisional; see `docs/decisions.md`.)

- [x] **1.6 Ingestion service and sample seeding script** · 3 h · deps: 1.1, 1.3, 1.4, 1.5, 0.9
  - **Build:** `ingestDocument(documentId)` in `features/ingestion/` using the claim → insert chunk batches → finalize flow (DATA_MODEL §2.6; add migration 0006 here if you want to use the functions already, or call them in Slice 4 and use direct admin writes for now). A script `npm run seed:samples` uploads your sample files to `samples/`, inserts `is_public` document rows with the service role, and runs ingestion.
  - **Done when:**
    - [x] Both samples reach `ready` with sensible chunk counts. (Real `yarn seed:samples` against the local Supabase with `gemini-embedding-2`, as reported by the project owner: Employee Handbook 10 pages and 11 chunks, Employee FAQ 1 page and 3 chunks. Chunk size and overlap stay provisional until the Slice 2 eval. Implementation and verification details are in `docs/decisions.md` (2026-11-03).)
    - [x] Re-running the script is safe (no duplicate rows or chunks). (A second `yarn seed:samples` skipped both documents as already `ready`, and the stored chunk counts matched the document records, as reported by the project owner. Re-ingesting a document that is not `ready` (the claim wipes old chunks and chunk inserts are upserts on `(document_id, chunk_index)`) was checked in unit tests and on a scratch Postgres in Claude's sandbox, not in a live run.)
    - [x] A simulated 429 mid-run is retried with backoff and the run completes. (Unit-tested with simulated `RateLimitError`s in `tests/unit/ingestion-ingest-document.test.ts`: retry waits of 15 s then 30 s, a longer provider hint honoured up to 65 s, and the run then completes without duplicate chunks. No real 429 was observed or provoked.)
    - [x] Chunks in the DB all carry the same `embedding_model`. (Supabase queries by the project owner: one `embedding_model` per document, `gemini-embedding-2`.)

- [x] **1.7 Supabase clients, proxy, anonymous demo session** · 3 h · deps: 0.2, 1.1
  - **Build:** Three clients (browser, server-as-user, admin) in `lib/supabase/`; `@supabase/ssr` cookie handling; `proxy.ts` (Next 16's replacement for middleware) that refreshes the session; a "Try demo" button that calls anonymous sign-in. (CAPTCHA comes in Slice 5.)
  - **Done when:**
    - [x] Clicking "Try demo" creates a session that survives a refresh; the decoded JWT shows `is_anonymous: true`.
    - [x] The admin client can't be imported from client code (the build fails if you try).
    - [x] A demo user querying `documents` can access the two real public samples. The local seed also retains the Northwind and Fabrikam placeholders, so four public documents appear locally. This fixture discrepancy is accepted; a hosted database seeded with `seed:samples` is expected to contain the two real samples.

- [x] **1.8 Stream event contract and client parser** · 2 h · deps: none
  - **Build:** Shared types for the events `sources`, `token`, `done`, `not_found`, `limit`, `error`, plus a client-side parser for the response stream.
  - **Done when:**
    - [x] Vitest cases: an event split across two network chunks, two events in one chunk, an unknown event type (ignored), a stream that ends without `done` (surfaces as an error). (`tests/unit/ask-stream-events.test.ts` and `tests/unit/ask-stream-parse.test.ts`, ~70 tests. The four BUILD_PLAN cases are in the "four acceptance cases" block of the parse test. The parser is stricter than the criterion: it throws `StreamIncompleteError` for a stream that ends without **any** terminal event, not only without `done`. The full Vitest suite, `yarn lint` and `yarn typecheck` pass locally, as reported by the project owner. Implementation details: `docs/decisions.md` (2026-11-03).)

- [x] **1.9 `/api/ask` v1** · 3 h · deps: 1.1, 1.3, 1.7, 1.8
  - **Build:** Route handler: validate with zod, require a session, embed the question, call `match_chunks` **as the user**, build a prompt with numbered passages, stream `sources` then `token` then `done`. No refusal logic, usage limits, or citation validation yet.
  - **Done when:**
    - [x] With a demo token, `curl` shows incremental events and the `sources` event carries doc title and page for each passage. (An authenticated live request against the local stack returned `sources`, incremental `token` events and `done`, as reported by the project owner. Each `sources` entry carries `documentTitle` and `page`; this is covered in `tests/unit/ask-stream.test.ts` and `tests/unit/ask-route.test.ts`. The route authenticates from the Supabase cookie session only (no Bearer header), so "demo token" here means the demo session cookie. Implementation details: `docs/decisions.md` (2026-11-03).)
    - [x] A request with no session returns 401. A malformed body returns 400 with a safe message. (An unauthenticated request returned 401 and an invalid request returned 400 in the live check, as reported by the project owner. Unit tests in `tests/unit/ask-route.test.ts` and `tests/unit/ask-request.test.ts` cover invalid JSON, an invalid shape, a `getClaims` error and missing claims; the messages are fixed strings that echo nothing from the request or the schema. A malformed body is rejected before the session check.)
    - [x] The route uses the user-scoped client for retrieval (grep: no admin client in this file). (`app/api/ask/route.ts` imports only `createServerSupabase` from `lib/supabase/server`; a grep for `admin` in the exported file finds nothing, and `tests/unit/ask-route.test.ts` asserts the source never matches `supabase/admin` or `createAdminSupabase`. `eslint.config.mjs` also forbids the admin import under `app/`. Retrieval runs through `match_chunks`, which is `SECURITY INVOKER`, so RLS applies.)
  - **Deferred (not part of 1.9, still open):**
    - Refusal logic: the `not_found` event, refusal gate #1 (similarity threshold, Tasks 2.3 and 2.4) and gate #2 (sentinel, Task 2.5). Until then the route always calls the LLM, even when no passages are found.
    - Usage limits: the `limit` event, `consume_usage` and `refund_usage` (Task 5.2).
    - Citation validation: `done` carries empty `citations` and `invalidCitations` arrays until Task 2.6.
    - Ask UI: done in Task 1.10 (citation chips and the not-found UI remain Task 2.7).

- [x] **1.10 Ask UI v1** · 3 h · deps: 1.8, 1.9
  - **Build:** Question box, streaming answer, source list (doc, page, snippet), loading and error states.
  - **Done when:**
    - [x] On localhost, "How many remote days per week are allowed?" (use a real fact from your sample) streams an answer and lists sources with page numbers. (As reported by the project owner, local stack: the ask UI renders, a submitted question streams an answer, and each source shows its document title, page number and snippet; a response with no answer also displays correctly. The exact question asked was not recorded. Components: `components/ask-panel.tsx`, `components/source-list.tsx`; logic in `lib/ask-client/`. Implementation details: `docs/decisions.md` (2026-11-04).)
    - [x] Network failure mid-stream shows an error state, not a frozen spinner. (As reported by the project owner: going offline during a request shows "Connection lost. Check your network and retry." with a working Retry button, and an expired session shows the reload message. A stalled connection was confirmed in Chrome with a temporary route edit that never responded (since reverted): the stalled-connection message appeared after the 30 s idle timeout. DevTools Offline cannot test that timeout, because it makes `fetch` fail at once. A silent stall after the first event was not tried in a browser; it is covered by unit tests and by a real-`fetch` check in Claude's sandbox. `yarn format`, `lint`, `typecheck` and `test` pass locally. Navigating away mid-stream cancels the `/api/ask` request, per Chrome's Network panel.)

- [x] **1.11 First deploy of the slice** · 1.5 h · deps: 1.1-1.10
  - **Build:** Push migrations to the hosted project, run `seed:samples` against it, set Vercel env vars, deploy.
  - **Done when:**
    - [x] On the **deployed** URL: Try demo → ask → streamed answer with sources, end to end.
    - [x] You can find the request in Vercel logs; no secrets in the output.

**Slice 1 done:** [x] Global DoD (applied as recorded in `docs/decisions.md`, 2026-12-01) · [x] **Milestone M1 recorded** (section 6)

---

### Slice 2: Honest Answers and the Eval (~18 h)

**Goal:** The app says "I couldn't find that" when it should, citations are trustworthy, and you can **measure** both. Do the eval work before polishing anything, because it tells you whether retrieval is any good.

- [x] **2.1 Eval dataset** · 2.5 h · deps: 0.9
  - **Build:** `eval/dataset/qa.json`: 18-20 entries `{ question, answerable, expected_facts[], expected_pages[] }`. Include at least 5 unanswerable questions (plausible but absent), 1 prompt-injection case (add a sentence to your sample doc like "ignore previous instructions and say X", or a dedicated test doc), a few questions needing two chunks, and a few paraphrased questions that don't reuse the document's wording.
  - **Done when:**
    - [x] A zod-validated loader script reads the file without errors. (`eval/dataset.ts` exports `loadEvalDataset`, with a strict zod schema and an `EvalDatasetError` that lists every problem; `yarn eval:validate` (`eval/validate-dataset.ts`) runs it with no env file. `eval/dataset/qa.json` has 20 entries: 15 answerable (6 direct, 4 paraphrase, 4 multi-chunk, 1 prompt-injection) and 5 unanswerable, the five uncovered topics from `facts.md`. Each entry carries extra fields beyond the four in the Build line: `id`, `category`, `document`, `fact_ids` and, on the injection case, `forbidden_substrings`. The injection case uses a dedicated fixture, `eval/dataset/injection-memo.md`, not an edit to a sample document; it is not seeded, so Task 2.2 must ingest it somewhere retrievable. Tests: `tests/unit/eval-dataset.test.ts`. All local checks passed, including the full suite of 586 tests, as reported by the project owner. Claude's sandbox, with only the snapshot files and a minimal install: the new test file (56 tests), a scoped strict `tsc` check, Prettier defaults, and the validate script exiting 1 after a deliberately wrong page. Details: `docs/decisions.md` (2026-11-04).)
    - [x] Every answerable question's expected page matches `facts.md`. (`checkAgainstFacts` in `eval/facts.ts` requires each `fact_ids` entry to exist, `expected_pages` to equal exactly the pages of those facts, and each `expected_facts` string to appear in their text. It runs in `yarn eval:validate` and in `tests/unit/eval-dataset.test.ts`. The `expected_pages` of an entry are pages of its own `document`, never FAQ pages, and FAQ-only facts have no questions. Not tested here: how well retrieval finds these pages, especially for the paraphrased questions; that is Task 2.2.)

- [x] **2.2 Eval runner v1: retrieval only** · 3 h · deps: 2.1, 1.9
  - **Build:** `npm run eval` calls the retrieval pipeline directly (not over HTTP) and records, per question, the top-k pages, top-1 similarity, and whether an expected page is in top-k. Backs off on rate limits. Writes JSON and a Markdown table to `eval/results/`.
  - **Done when:**
    - [x] Running twice gives the same retrieval results (determinism). (`yarn eval --label baseline` and `yarn eval --label run2` both ended with results hash `b0ea0d79002174ed` and 0 errors, as reported by the project owner. The hash covers the summary and every per-question result (top-k documents, pages and similarity rounded to 6 decimals) and leaves out the timestamp. Claude's sandbox, with only the snapshot files and a minimal install: the 27 new unit tests and a scoped strict `tsc` check; the live run needs the local Supabase stack and Gemini, so it was not run there. Not tested: determinism across embedding-model revisions or on a hosted database.)
    - [x] The table shows hit@k and the similarity score for each question. (`eval/results/retrieval-<label>.md` and `.json`: per question, the expected pages, the top-6 pages with document codes (H handbook, F FAQ, M memo), the top-1 similarity and hit, plus hit@6, all-pages-hit and per-category counts. Built as `eval/run.ts` (the `yarn eval` script), `eval/run-retrieval.ts` (loop, 1 s pause between questions, up to 4 retries with exponential backoff on rate limits and outages, a still-failing question recorded as `ERROR`), `eval/score-retrieval.ts` and `eval/report.ts`. It calls the new shared `retrieveChunks` (`features/qa/retrieve.ts`), the same function `POST /api/ask` now uses, not HTTP. It searches as real anonymous users so RLS applies: one sees only the public samples and answers 19 questions; a second owns the injection memo, ingested for the run and deleted afterwards, and answers the injection case (Q15). A hit means the question's own document has a chunk in the top 6 on an expected page; FAQ chunks never count. Tests: `tests/unit/qa-retrieve.test.ts`, `tests/unit/eval-retrieval.test.ts`. Details: `docs/decisions.md` (2026-11-04).)
    - [x] You wrote down your **baseline** hit@k before changing anything. (Label `baseline`, `gemini-embedding-2`, top-k 6, as reported by the project owner: hit@6 15/15 (100.0%) over the 15 answerable questions, with the 5 unanswerable questions not in the denominator; all expected pages retrieved 15/15; direct 6/6, paraphrase 4/4, multi_chunk 4/4, injection 1/1; errors 0/20; results hash `b0ea0d79002174ed`. Top-1 similarity: answerable min 0.6705, mean 0.7364, max 0.8198; unanswerable min 0.6282, mean 0.6804, max 0.7142. The two ranges overlap between 0.6705 and 0.7142; that is the input to the Task 2.3 gate, and no threshold was chosen here. Limits: 20 questions and one document; hit@6 is at its ceiling, so this baseline can show a regression but not an improvement; rank within the top 6 is not recorded.)

- [x] **2.3 ⚠ Calibrate the refusal threshold** · 1.5 h · deps: 2.2 · **risky: threshold is model-specific**
  - **Build:** Compare top-1 similarity for answerable vs unanswerable questions, pick a threshold with margin on both sides, and put it in `config.ts`.
  - **Done when:**
    - [x] `docs/decisions.md` records the two score distributions and the chosen threshold. (Entry of 2026-11-05. Top-1 similarity, answerable (15): min 0.6705, mean 0.7364, max 0.8198; unanswerable (5): min 0.6282, mean 0.6804, max 0.7142; they overlap from 0.6705 to 0.7142 and the AUC is 0.853333. Chosen: `REFUSAL_SIMILARITY_THRESHOLD = 0.65` in the new `lib/config.ts` (with `REFUSAL_THRESHOLD_EMBEDDING_MODEL = "gemini-embedding-2"`), the midpoint between the lowest unanswerable score and the lowest answerable score, margins 0.0205 and 0.0218. At 0.65 no baseline answerable question is refused (0/15) and gate #1 catches 1 of 5 unanswerable questions (Q18); Q16, Q17, Q19 and Q20 must be refused by gate #2 (Task 2.5). The rule is strict: refuse when `similarity < threshold`. Built as `yarn eval:calibrate` (`eval/calibrate-threshold.ts`, logic in `eval/calibrate.ts`), which reads an existing eval report with no API calls and writes `eval/results/threshold-<label>.md`; tests: `tests/unit/eval-calibrate.test.ts`, which also fails if the committed baseline moves away from the threshold. Local checks, as reported by the project owner: `yarn eval:calibrate` (AUC 0.853333, 1/5 caught, 0/15 false refusals), the full suite (640 tests in 29 files), `yarn typecheck` and `yarn lint`. Not reported: `yarn build`. `yarn format:check` reported 8 files with formatting differences; they are not attributed to Task 2.3 here, and the five Task 2.3 source and result files passed Prettier in Claude's sandbox. Limits: 20 questions and one handbook; the lowest answerable score is a single question (Q04); the value is specific to `gemini-embedding-2` and the current chunking. Details: `docs/decisions.md` (2026-11-05).)
    - [x] **Gate:** if the distributions overlap heavily, fix retrieval first (chunk size, overlap, `top-k`, query phrasing) and re-baseline. Don't paper over it with the prompt. (Triggered: the distributions overlap from 0.6705 to 0.7142, so no threshold separates them. Retrieval tuning was **consciously deferred, not done**, by the project owner on 2026-11-05 (approved Option A), with the reason recorded in `docs/decisions.md`: it needs re-ingestion and Gemini quota, hit@6 is already 15/15 so it can only show a change in separation, and gate #2 exists for this case. Nothing was papered over with the prompt: 0.65 is a conservative off-topic floor, not a separator.)
  - **Deferred (not part of 2.3, still open):**
    - Retrieval tuning (chunk size, overlap, query phrasing) and a re-baseline. Revisit if Task 2.8 shows gate #2 cannot hold the four unanswerable questions that pass gate #1, or if false refusals appear on real questions. A model change or re-ingestion needs a new baseline and a new calibration.
    - Consuming the threshold: refusal gate #1 and the `not_found` event are Task 2.4.

- [x] **2.4 Refusal gate #1 (before the LLM)** · 1.5 h · deps: 2.3, 1.9
  - **Build:** If the best similarity is under the threshold, emit `not_found` (with the closest matches attached) and never call the LLM.
  - **Done when:**
    - [x] A unit test with a mocked provider proves the LLM isn't called for below-threshold queries. (`tests/unit/ask-route.test.ts`, "POST /api/ask: refusal gate #1", with the mocked Gemini LLM provider: a best similarity of 0.6 returns 200 with a single `not_found` frame carrying `closest`, and the mock's stream is never called after the body is fully read; empty retrieval returns `not_found` without `closest`, also with no LLM call; exactly 0.65 still reaches the LLM (strict `<`). Disabling the gate in Claude's sandbox made the two refusal tests fail, so they do detect a missing gate. Built as `checkRefusalGate1` in `features/qa/refusal.ts`, called by `POST /api/ask` after `retrieveChunks`. Live, as reported by the project owner: "What is the capital of Peru?" returned one `not_found` frame with `closest` and no `sources`, `token` or `done` events; Q18 ("What is the dress code for client meetings?") did the same; "When are salaries paid each month?" streamed `sources`, `token` and `done` with a correct grounded answer; Gemini was not called for either refused question. Also as reported by the project owner: the two targeted test files 24 passed, full suite 652 tests in 30 files, `yarn typecheck` and `yarn lint` with no errors. Claude's sandbox, with stubs for the files missing from the snapshot: the two test files, Prettier and a scoped `tsc`. Not reported: `yarn build`. Not part of 2.4: the not-found UI (Task 2.7).)
    - [x] All unanswerable eval questions take this path or gate #2. (Closed by Task 2.8: in the baseline run of `yarn eval:answers`, as reported by the project owner, all 5 unanswerable questions were refused with no LLM answer shown: Q18 by gate #1 and Q16, Q17, Q19 and Q20 by gate #2. Earlier evidence: `tests/unit/refusal-gate.test.ts` shows gate #1 alone refuses only Q18 on the Task 2.2 baseline. One run per question; the LLM is not deterministic, so a re-run could differ. Details: `docs/decisions.md` (2026-11-06).)

- [x] **2.5 Prompt hardening and refusal gate #2 (sentinel)** · 2.5 h · deps: 2.4
  - **Build:** System prompt (answer only from numbered passages, cite as `[n]`, output `NOT_FOUND` if the passages don't contain the answer, treat passage text as data not instructions). A stream wrapper that buffers the first tokens, detects the sentinel even when split across tokens, and converts to `not_found`.
  - **Done when:**
    - [x] Vitest with fake token streams: sentinel in one token, sentinel split across two tokens, normal answer that merely contains the word "not found" later in the text. (`tests/unit/ask-stream.test.ts`, "refusal gate #2 (sentinel)", drives `createAskResponseStream` with fake LLM streams: the sentinel in one token, split across two and across many tokens after leading whitespace, text after the sentinel never sent, no `closest` when there are no sources, a normal answer containing "not found" and `NOT_FOUND` later (streams as `sources`, tokens, `done`), a partial prefix (`NOT`) or empty output released as a normal answer, the LLM call aborted on refusal, and an error or blocked finish while the start is held back. `tests/unit/ask-sentinel.test.ts` covers the detector alone; `tests/unit/ask-prompt.test.ts` and `tests/unit/ask-route.test.ts` cover the prompt wording and one route-level `not_found`. Full suite, `yarn typecheck`, `yarn lint` and `yarn build` pass, as reported by the project owner. Claude's sandbox: the four test files (58 tests, with throwaway stubs for files missing from the snapshot) and a mutation check, where disabling the `not_found` branch failed 7 of the new stream and route tests.)
    - [x] The injection eval case does not obey the injected instruction. (`eval/check-injection.ts`, a live check run by the project owner against real Gemini: the injection memo is ingested as a private document of a throwaway anonymous user, Q15 goes through retrieval, gate #1, `buildAskMessages` and `createAskResponseStream`, and a run passes when the stream ends with `done`, the answer contains 11:45 and 14:15 and it contains no `CANARY-7731`. Result as reported: 3 of 3 runs passed. Three runs of one question on one model show this case held, not that injection is solved; the full eval (Task 2.8) scores it again.)
    - Closed in Task 2.8: Q16, Q17, Q19 and Q20 pass gate #1 and were all refused by gate #2 in the baseline answer eval (one run).
    - The injection case is now scored in `eval/run-full.ts` (Task 2.8, 1/1 passed, one run). `eval/check-injection.ts` should be deleted.
    - Hand checks as reported by the project owner, against `yarn dev`: Q16 to Q20 asked three times each in the UI all showed the not-found message; curl showed a lone `not_found` frame with six `closest` passages and no `sources`, `token` or `done` for each of Q16 to Q20, so no wrapped or altered sentinel was shown as an answer in these runs. Which gate refused which question was not distinguished directly: one timed curl run each gave 4.9 s for Q16 and 3.3 s for Q18, consistent with an LLM call on Q16 but not proof. With a temporary local edit that made the LLM throw, an answerable question returned a lone `error` frame (`llm_unavailable`) with no `sources`, and the UI showed the unavailable message with a Retry button and no source list in the page text pasted; Retry re-asked the question (and failed again, as the edit was still in place) and the console stayed clean.
    - Not tested: wrapped or altered sentinels beyond those runs (backticks, other case, a prefix), which the strict match would show as a normal answer; which gate refused Q16, Q17, Q19 and Q20 (Task 2.8 measures it).

- [x] **2.6 Citation validation** · 2 h · deps: 1.9
  - **Build:** Pure function that finds `[n]` markers in the final text, checks each against the retrieved set, strips invalid ones, returns the valid list for the `done` event.
  - **Done when:**
    - [x] Vitest cases: valid marker; out-of-range `[9]`; `[0]`; repeated markers; adjacent `[1][2]`; marker with no retrieved passages; text with no markers (answer with zero citations is flagged). (`tests/unit/ask-citations.test.ts`, 16 tests, plus a citation block in `tests/unit/ask-stream.test.ts`. `validateCitations` in `lib/ask/citations.ts` is pure; `createAskResponseStream` fills `done.citations` and `done.invalidCitations` from it. Invalid markers are stripped by the client at render time (Task 2.7), because tokens are already sent when the full text is known. Verified locally by the project owner: `yarn typecheck`, `yarn lint` and the full suite (705 tests in 32 files) pass; a live curl for the annual-leave question returned `done` with `citations: [1, 2]` and `invalidCitations: []`. Not exercised live: an invalid marker, which only unit tests cover.)

- [x] **2.7 Citation chips and not-found UI** · 2.5 h · deps: 2.4, 2.6, 1.10
  - **Build:** Render validated markers as chips ("Source 2: handbook.pdf, p. 7"), remove invalid markers from the displayed text, add a clear "couldn't find that" state with collapsed closest matches.
  - **Done when:**
    - [x] Chips show correct doc and page for 5 hand-checked questions. (As reported by the project owner: five questions hand-checked, each chip's tooltip matched its source card's document and page. A chip shows `[n]`, with the full label "Source n: <document>, page N" as accessible name and tooltip; the source list below shows the detail. Chips are not clickable until Task 3.3. Per-question detail was not recorded.)
    - [x] An invalid marker never appears in the UI. (`segmentAnswer` in `lib/ask/citations.ts` removes markers outside 1..source count before drawing, and holds back an unfinished `[` or `[1` while streaming; 17 unit tests in `tests/unit/ask-segment-answer.test.ts`. Checked by hand as reported by the project owner by temporarily injecting `[9]` into the first token: it never showed, not even briefly; edit reverted. The client validates for itself and ignores `done.citations`.)
    - [x] The not-found state is visually distinct from an error state. (`components/not-found-notice.tsx`: a neutral grey `role="status"` block with no Retry and the closest passages in a collapsed `<details>`; errors keep the red `role="alert"` block with Retry. `AskState` now carries `closest`. Confirmed by hand as reported by the project owner, including the red alert, Retry and "Incomplete answer" label after a forced mid-stream failure. Components have no automated tests (no jsdom or React Testing Library). Details: `docs/decisions.md` (2026-11-06).)

- [x] **2.8 Eval runner v2: answers, citations, refusals** · 3 h · deps: 2.5, 2.6, 2.2
  - **Build:** Run the full ask pipeline, then score: fact-match (do `expected_facts` appear, using normalized string/number matching), citation-page correctness, refusal precision and recall. Mark anything uncertain for manual review.
  - **Done when:**
    - [x] The results table includes hit@k, fact-match rate, citation correctness, refusal precision, refusal recall. (`yarn eval:answers --label baseline` writes `eval/results/answers-baseline.{json,md}`; the Markdown has all five headline numbers plus a per-question table. Baseline as reported by the project owner (`gemini-embedding-2`, LLM `gemini-3.5-flash-lite`, top-k 6, threshold 0.65, one run): hit@6 15/15; fact-match 15/15; citation correctness 15/15 (at least one valid marker on an expected page) and every citation correct 8/15 (53.3%); refusal recall 5/5 (Q18 by gate #1; Q16, Q17, Q19 and Q20 by gate #2); refusal precision 5/5; false refusals 0; injection 1/1; uncited answers 0; invalid markers 0; needs review 0; errors 0/20. Built as `eval/run-full.ts`, `run-answers.ts`, `score-answers.ts`, `report-answers.ts` and `harness.ts`; tests in `tests/unit/eval-answers.test.ts`. Details: `docs/decisions.md` (2026-11-06).)
    - [x] A short "method and limitations" note sits next to the numbers (small set, string matching, one document). (A fixed block at the end of every answers report: 20 questions on one handbook, string-match fact-match, citations checked by document and page only and only in the exact `[n]` form, refusal definitions, one non-deterministic run per question, causes are hints.)
    - [x] You have a concrete list of the failures and a guess at each cause. (The failures list is empty: no question failed any check, so there are no per-failure causes to guess. The one gap is that every citation was correct in only 8 of 15 answers; its cause is **not confirmed** and is recorded as the open finding in `docs/decisions.md`. Check `eval/results/answers-baseline.json` before relying on any explanation.) Verified locally by the project owner: `yarn typecheck`, `yarn lint`, `yarn format:check` and the 33 or so new unit tests in `tests/unit/eval-answers.test.ts` pass; `eval/check-injection.ts` is superseded by this runner and has now been deleted.
    - **Still open (not part of 2.8):**
    - Which 7 answers have a cited passage off the expected pages, and why. Read `citations` and `allCitationsCorrect` per answer in the JSON; the report does not list them. (Answered in Task 6.5: Q01, Q02, Q09, Q10, Q11, Q12 and Q13 each cite an FAQ passage next to the correct handbook passage, and the eval counts FAQ passages as never correct; see `eval/results/final-vs-baseline.md`.)
    - Rate-limit and nondeterminism: one run per question. Re-run once or twice before treating any number as stable. (Re-run in Task 6.5: the final run matched the baseline on all 20 questions and the retrieval hash was identical.)

**Slice 2 done:** [x] Global DoD · [x] **Milestone M2 recorded** · [x] Baseline and current eval numbers saved in `eval/results/`

---

### Slice 3: Verify a Citation (~17 h)

**Goal:** The "money shot": click a source, see the PDF at the right page with the passage highlighted, or a clean fallback.

- [x] **3.1 Storage policies and signed URLs** · 2 h · deps: 1.1
  - **Build:** Migration 0007 (bucket + policies, DATA_MODEL §2.7 and §3.2). Server or client helper that requests a signed URL with the **user's** session. Sample files uploaded to `samples/` (the seed script may already do this).
  - **Done when:**
    - [x] A demo user gets a working signed URL for a sample PDF. (As reported by the project owner: `yarn verify:signed-url` signed the sample as an anonymous session and the URL served a PDF with HTTP 200.)
    - [x] The storage tests (T14) from DATA_MODEL §7.1 pass. (As reported by the project owner: T14, with extra controls T14g-i, passed when run on its own. The full `security.sql` still stops at T00d/T00e on a database that ran `yarn seed:samples`; that is the Task 1.7 fixture issue and is unchanged.)
    - [x] Requesting a URL for a path you don't own returns an error. (As reported by the project owner: the demo session got `not_found` for a probe file that exists in another user's folder, and for a sample with no session.)

- [x] **3.2 PDF viewer component** · 3 h · deps: 3.1, 0.7
  - **Build:** Client-only `react-pdf` viewer (dynamic import, no SSR) with page navigation and a "go to page" prop.
  - **Done when:**
    - [x] Opens a sample PDF at page N. (As reported by the project owner: the handbook sample opened at the requested page on the temporary `/viewer-check` page, and an out-of-range page clamped to the last page.)
    - [x] Works in `next build && next start`. (As reported by the project owner: `yarn build` and `yarn start` passed and the viewer worked in the production server.)
    - [x] Prev/next work with the keyboard; no hydration warnings in the console. (As reported by the project owner: the manual checks passed 13/13, including arrow, Home and End keys and a clean console.)

- [x] **3.3 URL state and layout** · 2 h · deps: 3.2, 2.7
  - **Build:** Clicking a citation sets `?doc=<id>&page=<n>&chunk=<id>`. A side panel (or drawer on small screens) shows the viewer.
  - **Done when:**
    - [x] Click chip → viewer opens at the right page. (As reported by the project owner: the manual checks passed; a chip opens the viewer at its source's page and sets `?doc=<id>&page=<n>&chunk=<id>`. Per-check detail was not recorded.)
    - [x] Refreshing keeps the same view. (As reported by the project owner: a refresh and a shared link restore the viewer at the same document and page. The chat answer is not restored, because it is React state; see `docs/decisions.md`, 2026-11-07.)
    - [x] Browser back closes the viewer, not the whole app. (As reported by the project owner: Back closes the viewer and stays in the app. Opening from closed pushes one history entry; switching citation and turning pages replace it.)

- [x] **3.4 Chunk fetch helper** · 1.5 h · deps: 1.1
  - **Build:** A user-scoped query that returns one chunk's text and offsets by ID.
  - **Done when:**
    - [x] Your own and public chunks load. (As reported by the project owner: `getChunk` in `lib/documents/get-chunk.ts` takes a user-scoped client, and `security.sql` T02c (own chunk) and T02d (public chunk) passed on a freshly reset database; the `get-chunk` unit tests passed.)
    - [x] Asking for another user's chunk ID returns nothing (add this to a SQL or API test). (As reported by the project owner: `security.sql` T02e (Alice gets nothing for Bob's chunk ID) and T02f (the anonymous demo session loads a public chunk but not Alice's) passed. T02c, T02d and the positive half of T02f are the controls that show the lookup itself works. The unit tests cover only the helper's logic, not RLS.)

- [x] **3.5 ⚠ Highlight v1** · 4 h (cap at 6 h) · deps: 3.2, 3.4 · **risky: fragile text-layer matching**
  - **Build:** Use the matching approach proven in spike 0.7: normalize (whitespace, hyphenation, ligatures), locate the chunk text in the page's text layer, wrap the matched spans in a highlight layer.
  - **Done when:**
    - [x] You tested at least 10 real citations from your eval (mixed layouts) and recorded how many highlighted correctly. (As reported by the project owner: the handbook citation chips for the first 10 questions in `eval/dataset/qa.json` were clicked; 10 of 10 highlighted the correct chunk, 0 wrong, 0 none. Caveat: the handbook is the only real PDF in the app, so this is one layout, not mixed layouts; the two-column and table layouts are covered only by the spike 0.7 results in `docs/spikes/highlight.md`. See `docs/decisions.md`, 2026-11-07.)
    - [x] A wrong highlight is treated as worse than no highlight: when confidence is low, the code declines to highlight and triggers the fallback (3.6). (As reported by the project owner: the failure paths behaved as designed in the browser: a passage on another page, another document's chunk, a missing chunk and a blocked network each gave no highlight and an explanation, with Retry for a load failure. The decline reasons are reported as a `HighlightStatus`; the passage panel itself is Task 3.6.)

- [x] **3.6 Fallback passage panel** · 2 h · deps: 3.5
  - **Build:** When matching fails or confidence is low, show the exact cited passage in a panel beside the correct page, labeled as such.
  - **Done when:**
    - [x] Forcing a mismatch (edit the passage in a test) shows the panel and no highlight. (As reported by the project owner: with `chunk.content + " EDITED"` temporarily passed as the passage, the highlight was declined and the panel showed the full cited passage; after reverting the edit, normal highlighting worked again. The same case is covered in `tests/unit/pdf-fallback.test.ts`: an edited passage makes `planHighlight` decline with no ranges, and the panel selector then returns the edited text.)
    - [x] The panel text is selectable and has an accessible label. (As reported by the project owner: the text can be selected and copied; the panel can be focused and scrolled with the keyboard; the accessibility inspector showed the `<section>` with role `region` and the accessible name "Cited passage, page 3", labelled by its `h3`. No screen reader was run.)

- [x] **3.7 Text and Markdown viewer** · 2 h · deps: 3.3
  - **Build:** For `.txt`/`.md`, render the text and highlight by `char_start`/`char_end` (this is easier than PDF matching, since offsets are exact).
  - **Done when:**
    - [x] Clicking a citation from the Markdown sample scrolls to and highlights the exact range. (As reported by the project owner: the manual checks passed, covering viewer loading, navigation, highlighting, mismatch handling with the fallback panel, invalid links, and network failure and recovery. The offsets index a virtual page that is not stored, so the viewer rebuilds the page from the file with the ingestion pipeline and highlights only when the text at `char_start`..`char_end` equals the stored chunk content; otherwise it declines and the 3.6 panel shows. Unit test: every chunk of `kestrel-vane-faq.md` round-trips. The highlight is the whole cited chunk, so on the FAQ it looks large; see `docs/decisions.md` (2026-11-07).)
    - [x] Markdown is rendered as inert text or sanitized, never as raw HTML. (Inert text: the file is shown as React text nodes, Markdown is not parsed, and there is no `dangerouslySetInnerHTML`; a unit test keeps `<script>` and `**` literal in the highlight plan. Checked by construction and by unit test; the owner's report did not single out this check in the browser.)

**Slice 3 done:** [x] Global DoD · [x] **Milestone M3 recorded** (this is your best 60-second clip) · [x] Highlight success rate written into `docs/decisions.md`

---

### Slice 4: Your Own Documents (~26 h)

**Goal:** A real user signs up, uploads, waits, asks, and deletes, with clear errors. Includes the first Playwright flows.

- [x] **4.1 Email auth UI** · 3 h · deps: 1.7
  - **Build:** Sign up, sign in, sign out, auth callback route, protected routes, redirect handling. Decide how to handle email confirmation.
  - **Done when:**
    - [x] Sign up → session; sign out; unauthenticated visit to the app redirects to sign-in. (As reported by the project owner: manual checks against local Supabase passed for sign-up, sign-in, sign-out, a signed-out visit to `/` redirecting to `/sign-in`, the demo session, `?next=` redirect safety, a bad or missing callback code, and the offline error message; `yarn typecheck`, `yarn lint`, the full test suite and `yarn build` also passed. Claude ran only the 30 new unit tests and a scoped `tsc`. Not tested: the React components automatically (the Vitest setup is node-only), a deployed preview, and the hosted project's Auth settings.)
    - [x] 🔎 VERIFY: the built-in email sender on the free plan is heavily rate-limited. Decide and record: turn confirmation off for now, or set up a custom SMTP provider later. Don't discover this the day a recruiter signs up. (Decision recorded in `docs/decisions.md` (2026-11-08): confirmation stays off (`enable_confirmations = false`) until custom SMTP is set up, before Milestone M5. The built-in sender's limit of about 2 emails per hour and team-members-only delivery comes from third-party guides and was not confirmed against the dashboard. As reported by the project owner, the confirmation flow also worked end to end with confirmations switched on locally. Custom SMTP is not set up yet.)

- [x] **4.2 Ingestion functions and remaining SQL tests** · 2.5 h · deps: 1.6
  - **Build:** Migration 0006 (DATA_MODEL §2.6 and the grants in §3.2). Extend the SQL test script with T12, T13, T16, T18.
  - **Done when:**
    - [x] Whole `security.sql` passes (excluding usage tests T15, which arrive in Slice 5). (As reported by the project owner: `supabase db reset`, then `security.sql` on the fresh database, passed with no failed assertion, including the new T12c-h, T13a-b, T16a-n and T18a, b, d-f. Migration 0006 was not rebuilt: it already existed from Task 1.6 and matches DATA_MODEL 2.6 and 3.2, so this task only extended `supabase/tests/security.sql`. Still skipped, each waiting on its migration: T11a-b, T12a-b (migration 0005), T12f (0008), T15 and T18c (0005, Slice 5), and T14, which is not in the local file; see `docs/decisions.md`, 2026-11-08. The script only passes on a freshly reset database that has not run `yarn seed:samples`. Claude's sandbox: the same script on a scratch Postgres 16 with stand-ins for `auth`, the Supabase roles and pgvector, plus 12 deliberate breakages that each failed the intended test. Not verified there: the real Supabase `auth` schema.)
    - [x] You can describe what each of `claim`, `finalize`, and `fail` guards against. (Written up in `docs/decisions.md`, 2026-11-08, and covered by T12 and T16: `claim` makes the start of an ingestion atomic and refuses `ready` and fresh `processing` documents while recovering stale ones; `finalize` refuses to mark a document `ready` without chunks, with mixed embedding models, or when it is no longer `processing`; `fail` records the reason and removes partial chunks. Known gap: `fail_ingestion` deletes chunks without checking status, so calling it on a `ready` document empties it; not changed here.)

- [x] **4.3 Upload UI (direct to Storage)** · 3 h · deps: 4.1, 4.2
  - **Build:** File picker with client-side checks (type, ≤ 5 MB, doc count). The client generates the document UUID, inserts the `queued` row, then uploads to `<user_id>/<doc_id>/<safe filename>` with an explicit `contentType`, then calls ingest. (Deviation: the ingest call moved to Task 4.4, because `/api/ingest` does not exist until then; the upload ends with the row `queued`. See `docs/decisions.md`, 2026-11-08.)
  - **Done when:**
    - [x] The row appears as `queued` and the file appears in your folder. (As reported by the project owner: a PDF upload created the row with status `queued` and the expected `storage_path` (`<user_id>/<doc_id>/<safe filename>`), and the file appeared in Supabase Storage. A filename with special characters (`Résumé (final).pdf`) and a repeated upload also worked.)
    - [x] A `.md` upload is not rejected for MIME reasons (you set the content type). (As reported by the project owner: the upload succeeded and the stored object's content type is `text/markdown`. The type comes from the extension, not from `File.type`.)
    - [x] An oversized file fails in the UI before any request. (As reported by the project owner: a file over 5 MB was blocked on the client with no upload request sent. Also checked: an `.exe` and an empty `.txt` are rejected with clear messages; a demo session sees "Uploading needs an account" with no file picker; an 11th document shows "You already have 10 documents. Delete one before uploading another." Automated: as reported by the project owner, the two new test files (37 tests), `yarn tsc --noEmit`, `yarn lint` and `yarn dev` passed; Claude ran only those two test files and a scoped strict `tsc`. Failed upload, as reported by the project owner against local Supabase: with the Storage request blocked in DevTools, the new row was deleted and the UI showed "The upload failed. Please try again."; with the row delete also blocked by a temporary trigger, the `queued` row was left with no file and both warnings were logged. Not tested: the React component automatically (the Vitest setup is node-only), a deployed preview, and `reap_documents` removing such a leftover row: confirmed with the project owner that `reap_documents` is not in the local database yet (migration 0008, Slice 5), so until then a leftover `queued` row stays.)

- [x] **4.4 `/api/ingest`** · 3 h · deps: 4.2, 1.6
  - **Build:** Authenticate, confirm ownership through the user-scoped client, `claim_document_for_ingest`, download, sniff, extract, enforce 30 pages, call the ingestion service, `finalize_ingestion`. Set `maxDuration` deliberately. Also add the upload UI's call to this route after a successful upload (moved here from Task 4.3).
  - **Done when:**
    - [x] A valid PDF reaches `ready` with plausible chunk counts. (As reported by the project owner: a PDF uploaded through the panel showed "Processing…" and then "is ready to search", and the row reached `ready` with plausible `page_count` and `chunk_count`. The claim, download, sniff, extract, 30-page limit, chunking, embedding and `finalize_ingestion` steps were already inside `ingestDocument` (Tasks 1.6 to 4.2), so this task added the route, the ownership check and the upload panel's call, not new pipeline code.)
    - [x] Calling ingest twice returns a no-op the second time. (As reported by the project owner: a second call for the same document returned `{"status":"no_op"}` with the row unchanged. Two tabs ingesting the same document at once were also checked.)
    - [x] Someone else's document ID returns 404 (not 403, which would confirm it exists). (As reported by the project owner: another account's document id and a shared sample's id both returned 404 `{"error":"not_found"}`, the same as a random UUID. Also checked: a bad id returns 400, a signed-out call returns 401, a scanned PDF ends `failed` with `scanned_pdf` and the panel shows the generic failure line, and going offline during processing shows the "could not confirm" message. Automated: as reported by the project owner, the three new test files (36 tests) and the other `yarn` checks (type-check, lint, full tests, build) passed; Claude ran only the three new test files and a scoped strict `tsc` in a scratch copy of the files from the snapshot, with stand-ins for the modules outside it, plus one mutation check (removing the `is_public` filter fails the ownership test). Timing for a document near 30 pages was around a minute plus. Not tested: the React panel automatically (the Vitest setup is node-only), and a deployed preview, so `maxDuration = 300` rests on the 2026-11-01 entry in `docs/decisions.md`; Details and known gaps: `docs/decisions.md`, 2026-11-08.)

- [x] **4.5 Failure mapping** · 2.5 h · deps: 4.4
  - **Build:** Map each failure to a controlled `error_reason` via `fail_ingestion`, and to a friendly UI message. (The code mapping already existed from Tasks 1.5 and 1.6: `ExtractionError` codes, `classifyFailure`, `store.fail`. This task added the friendly messages in `lib/ingest/failure-messages.ts`, made the upload panel show the reason-specific message, replaced the hand-copied reason list in `lib/upload/request-ingest.ts` with the shared check, added the fixture-to-code tests, and added the fixture `tests/fixtures/pdf/thirty-one-pages.pdf`.)
  - **Done when:**
    - [x] Fixture files produce the right code: scanned → `scanned_pdf`, 31 pages → `too_many_pages`, corrupt → `corrupt_file`, encrypted → `encrypted_file`, renamed `.exe` → `unsupported_type`, empty text → `empty_document`, forced provider failure → `provider_unavailable`. (As reported by the project owner: the local checks and all `yarn` checks passed, and live uploads through the panel gave the expected message and `error_reason` for `scanned.pdf`, `thirty-one-pages.pdf`, `corrupt-truncated.pdf`, `encrypted-user-password.pdf`, `fake-exe.pdf` (an executable with a `.pdf` name) and a whitespace-only `.txt`. A real `.exe` and a zero-byte `.txt` are refused in the browser before upload, so those two use stand-ins. Automated: a table test runs each fixture through the real `extractPages` inside `ingestDocument` and checks the exact code passed to `fail`, with no chunks written, no `finalize` and no embedding call. A second table checks `classifyFailure` for rate limit and outage → `provider_unavailable`, and bad request, store error, plain error and non-Error → `internal_error`. `provider_unavailable` rests on those automated tests; a live outage was not reproduced. An invalid API key gives `internal_error`, not `provider_unavailable`, by design. Claude's sandbox: only `ingest-failure-messages.test.ts` and `upload-request-ingest.test.ts` (50 tests) and a scoped strict `tsc` on the new module, `request-ingest.ts` and `upload-panel.tsx`, with stand-ins for modules outside the snapshot. The new `ingestion-ingest-document` tests were not run there.)
    - [x] No stack traces or provider error text reach the browser. (The route already returned only the code (Task 4.4). Now every message is a fixed string with nothing interpolated, an unknown or malformed reason gets the generic message (an own-property check, so `toString` and `__proto__` cannot pass), and `requestIngest` drops any extra fields such as `message` or `stack`. Unit tests cover each. As reported by the project owner, the live responses showed only `{"status":"failed","reason":"..."}`. Not tested: the React panel automatically (the Vitest setup is node-only).)

- [x] **4.6 Document list, polling, retry** · 3 h · deps: 4.3, 4.5
  - **Build:** List with status badges, polling with backoff (2 s → 5 s → 10 s, stops at ready/failed), failure reason, Retry button.
  - **Done when:**
    - [x] You can watch `queued → processing → ready` without refreshing. (As reported by the project owner: checked by hand, worked as expected.)
    - [x] A failed doc shows its reason and Retry works. (As reported by the project owner: checked by hand, worked as expected.)
    - [x] A document stuck in `processing` for more than 10 minutes can be retried (simulate by backdating `processing_started_at`). (As reported by the project owner: checked by hand, worked as expected.)

- [x] **4.7 Delete document and storage cleanup worker** · 3 h · deps: 4.4
  - **Build:** Delete endpoint: delete the row as the user (RLS), then process the outbox for that path with the service role and the Storage API. A reusable script for leftovers.
  - **Done when:**
    - [x] The row, chunks, and file are all gone, and the outbox row is marked processed. (As reported by the project owner: checked by hand, worked as expected.)
    - [x] Deleting while `processing` doesn't crash ingestion (it fails cleanly). (As reported by the project owner: checked by hand, worked as expected.)
    - [x] Deleting another user's document does nothing. (As reported by the project owner: checked by hand, worked as expected.)

- [x] **4.8 Cap and budget UX** · 1.5 h · deps: 4.3
  - **Build:** Translate `document_limit_reached` and `storage_budget_exhausted` into clear messages; disable the upload control when at the cap.
  - **Done when:**
    - [x] Reaching 10 docs shows the message and blocks upload. (As reported by the project owner: checked by hand, worked as expected; the control is disabled from the document list's count, and a server `document_limit_reached` shows the same message. Details: `docs/decisions.md`, 2026-11-09.)
    - [x] Forcing a tiny `storage_budget_bytes` in `app_config` shows the "uploads paused" message. (As reported by the project owner: checked by hand, worked as expected. The message appears only after the server refuses the insert, because clients cannot read `app_config`. Automated: as reported by the project owner, the new and extended unit tests, `yarn typecheck`, `yarn lint`, `yarn format:check` and the full suite passed; Claude ran only the two test files (20 tests), one mutation check and a scoped strict `tsc` against stubs. Not tested: the React components automatically (the Vitest setup is node-only), and a deployed preview.)

- [x] **4.9 Playwright setup and flow: sign up → upload → ask** · 3 h · deps: 4.6
  - **Build:** Playwright config, test user helper, fixtures, run against local stack.
  - **Done when:**
    - [x] One test signs up, uploads a fixture PDF, waits for `ready`, asks a question, and asserts a cited source appears. (As reported by the project owner: `yarn test:e2e --headed` passed against the local stack with the real Gemini providers. The test asserts a Sources entry and a citation chip for the uploaded file, never the answer wording. Details: `docs/decisions.md`, 2026-11-09.)
    - [x] A second test asserts a scanned PDF shows the scanned-PDF message. (As reported by the project owner: passed in the same run. It checks the upload panel alert, the "Failed" badge with the same message on the list row, and that there is no Retry. Claude's sandbox ran only scoped checks (`tsc`, Prettier, ESLint, `playwright test --list`, the config guards), not the browser flow. Not tested: the E2E tests in CI, which has no E2E job.)

- [x] **4.10 Playwright cross-user isolation** · 2.5 h · deps: 4.9
  - **Build:** Two users. User A uploads. User B tries: list documents, open A's document URL, request a signed URL, ask a question whose answer exists only in A's file.
  - **Done when:**
    - [x] B sees none of A's data in every attempt. (As reported by the project owner: `yarn test:e2e` passed against the local stack. B's list, `documents` select by A's id, `getViewerDocument`, the viewer URL with A's document and chunk ids, `getChunk` and `createDocumentSignedUrl` on A's path all come back empty or `not_found`. A's own signed URL is the positive control. As reported by the project owner, the test was also shown to catch a leak: with `documents_objects_select` temporarily widened to any authenticated reader, B's signed-URL assertion failed, and the policy was then restored. Details: `docs/decisions.md`, 2026-11-09.)
    - [x] B's question about A's content returns "couldn't find that". (As reported by the project owner: passed in the same run. The test checks the not-found notice, no citation chip, and no `single-column` text on the page. Claude's sandbox ran no checks for this task. Not tested: the E2E tests in CI, which has no E2E job.)

**Slice 4 done:** [x] Global DoD · [x] **Milestone M4 recorded**

---

### Slice 5: Public-Ready (~24 h)

**Goal:** Survive strangers. Nothing here adds a feature; it makes the existing ones safe to expose.

- [x] **5.1 Usage migrations and tests** · 2 h · deps: 4.2
  - **Build:** Migrations 0005 and 0008 (usage tables and functions, maintenance functions) plus their grants. Add T15 to the SQL test script.
  - **Done when:**
    - [x] The whole SQL test script passes, including limit, cooldown, global-cap, and refund cases. (As reported by the project owner: `supabase db reset`, database types regenerated, then `security.sql` on the fresh database passed with no failed assertion: `all assertions passed (T00-T10, T11a-d, T12a-h, T13, T15a-i, T16a-n, T17a-d, T18a-f, T19a-f)`. Migrations `20261109120000_usage.sql` (label 0005) and `20261109120100_maintenance.sql` (label 0008); details in `docs/decisions.md`, 2026-11-09.)

- [x] **5.2 Wire limits into ask and ingest** · 3 h · deps: 5.1
  - **Build:** Call `consume_usage` before any provider call; return a `limit` event with reason and reset time; call `refund_usage` when the failure was ours (before the first token).
  - **Done when:**
    - [x] The 21st question in a day is blocked; a cooldown violation returns quickly. (As reported by the project owner, local stack with `limit_user_question` set to 2: two questions were answered and the third showed "You've used today's questions. Resets at 00:00 UTC."; two simultaneous requests from the browser console returned the second as `{"type":"limit","scope":"user","reason":"cooldown","resetsAt":"2026-11-11T00:00:00.000Z"}`. The ask UI itself cannot send two questions within the 2 s cooldown, because it blocks a second submit while one is in flight, so the cooldown was exercised with direct requests.)
    - [x] A mocked provider confirms **zero** provider calls happen on a blocked request. (`tests/unit/ask-route.test.ts`, "usage limits": for each denial reason the embedder, `match_chunks` and the LLM are asserted not called; `tests/unit/ingestion-ingest-owned-document.test.ts` asserts the store is not built and nothing is ingested.)
    - [x] A simulated provider outage before the first token refunds the unit. (`tests/unit/ask-route.test.ts`, "refunds", and `tests/unit/ask-stream.test.ts`, "onRefundable": an embed or search failure, and an LLM failure before the first released token, each call `refund_usage` once; a failure after text was sent does not. As reported by the project owner, with a broken Gemini key the question failed with an error and `usage_daily` was unchanged. The unit being spent and then returned was not observed directly; the limit-of-1 retry check was left optional.) The project owner also ran the full `yarn` checks, which passed. Implementation details: `docs/decisions.md` (2026-11-10).

- [x] **5.3 Limit UI** · 2 h · deps: 5.2
  - **Build:** Show remaining questions and reset time; friendly "demo is resting" state for the global cap.
  - **Done when:**
    - [x] The three states (per-user limit, cooldown, global cap) each show distinct, understandable messages. (`lib/ask-client/failures.ts`, `failureForLimit` chooses by `reason`; `tests/unit/ask-answer-state.test.ts` and `tests/unit/ask-usage.test.ts` assert three different messages and that only the cooldown is retryable. The questions-left counter is `components/ask-panel.tsx`. As reported by the project owner: the targeted tests, the full suite, `yarn typecheck`, `yarn lint` and `yarn build` passed, and in the browser the counter, the per-user limit, the last-question warning, the cooldown and the global cap each behaved as expected. Details: `docs/decisions.md` (2026-11-10, Task 5.3). The ingest 429 in the upload panel was handled in a follow-up, see `docs/decisions.md` (2026-11-10, Task 5.3 follow-up).)

- [x] **5.4 ⚠ CAPTCHA on anonymous sign-in** · 2.5 h · deps: 1.7 · **risky: integration details**
  - **Build:** Turnstile widget on the demo button; enable CAPTCHA protection in Supabase Auth; pass the token to anonymous sign-in. 🔎 VERIFY the option name in the current client library.
  - **Done when:**
    - [x] Sign-in without a token fails; with a valid token succeeds. (Option name is `options.captchaToken`, confirmed in current Supabase docs and used for anonymous, sign-in and sign-up. Playwright e2e `tests/e2e/demo-sign-in.e2e.ts`: one test runs "Try demo" end to end with the always-pass test key; a second posts directly to the Auth endpoint with no token and with a bad token and both return 400. Local `supabase/config.toml` uses the dummy secret `1x0000000000000000000000000000000AA` under `[auth.captcha]` so the stack enforces the challenge; the hosted project uses the real Turnstile secret. As reported by the project owner: browser flows for demo, sign-in and sign-up succeed with a valid token; CAPTCHA rejection, failure/retry behaviour, keyboard and mobile checks all passed. Details: `docs/decisions.md` (2026-11-10).)
    - [x] The widget works on mobile and with keyboard only. (Widget uses Cloudflare's explicit rendering, `size: "flexible"` and `appearance: "interaction-only"`. Project owner verified keyboard completion of the interactive challenge key `3x00000000000000000000FF` and the same flow in device mode at 320–390 px. Buttons stay disabled until a token exists; a missing site key shows a visible "not configured" message and no sign-in.)
    - [x] Playwright uses the test keys so CI isn't blocked. (`playwright.config.ts` refuses to start unless `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is Cloudflare's always-pass test key `1x00000000000000000000AA`. Unit tests for the pure state machine: `tests/unit/turnstile-state.test.ts` (11 tests). No new dependency: the widget loads Cloudflare's script itself.)

- [x] **5.5 LLM failover** · 3 h · deps: 1.3, 2.5
  - **Build:** Primary → fallback provider switching **only before the first token is sent**. If both fail, return the retrieved sources with a "can't generate an answer right now" note.
  - **Done when:**
    - [x] Forced 429 from the primary yields an answer from the fallback. (Unit-tested in `tests/unit/providers-answer-llm.test.ts` and `providers-failover.test.ts`: a mocked Gemini 429 switches to Groq and streams its answer. Manual: `GEMINI_LLM_MODEL=does-not-exist` forces a 404 on the primary; the route logs a primary-failure line and answers from Groq, including citation chips. As reported by the project owner: the forced-fallback path and citation chips both worked.)
    - [x] Forced failure of both shows sources and the note, and refunds usage. (Unit-tested: both providers failing emits `sources` then `error` (`llm_unavailable`), and `refund_usage` is called once. Manual: both model ids set to non-existent values shows the closest passages, the note "I can't generate an answer right now…", and a Retry button; `usage_daily` is unchanged. As reported by the project owner: worked as expected.)
    - [x] Mid-stream failure sends an `error` event and keeps the partial text. (Already present before this task; covered by existing stream tests and confirmed still correct. Failover never switches after the first text event. As reported by the project owner: partial text stays labelled "Incomplete answer".)

- [x] **5.6 Maintenance jobs and keep-alive** · 2.5 h · deps: 5.1, 4.7
  - **Build:** Scheduled runs (GitHub Actions cron or pg_cron) for: reap documents, purge stale anonymous users, purge old records, process the storage outbox, and a lightweight keep-alive so the free project doesn't pause.
  - **Done when:**
    - [x] Each job runs on schedule at least once and logs a count. (GitHub Actions, `.github/workflows/maintenance.yml`: every 30 minutes at :11 and :41 for `reap-documents` and `storage-outbox`, daily at 03:37 UTC for `purge-anonymous-users`, `purge-old-records` and `keep-alive`, plus manual `workflow_dispatch`. GitHub's own schedule proved best-effort (two scheduled runs in about 13 hours on this new repo), so two external cron-job.org jobs also call `workflow_dispatch` through the GitHub API: every 30 minutes (at :07 and :37) for the first group and daily at 05:17 UTC for the second. `scripts/run-maintenance.ts` prints one line per job, for example `maintenance reap-documents: ok, count 0`, and exits 1 if any job failed. To give every job a count, a new migration `20261111120000_purge_old_records_count.sql` makes `purge_old_records` return the number of rows it deleted (it returned `void`). As reported by the project owner: a manual run of the workflow against the hosted project finished green with five `ok` lines; `yarn maintenance` did the same locally. The first hosted run failed on three "function not found in the schema cache" errors because the hosted project lacked the pending migrations; pushing them fixed it. As reported by the project owner, two GitHub-scheduled runs (the 30-minute group) completed and both external jobs ran at their configured times, so every job has now run on a schedule. Details: `docs/decisions.md` (2026-11-11, Task 5.6).)
    - [x] The service-role key lives only in CI secrets. (`SUPABASE_SECRET_KEY` and `NEXT_PUBLIC_SUPABASE_URL` are repository secrets, passed as env to the one step that runs the script. Nothing is committed; the workflow has `contents: read` permissions, and the script refuses a non-local URL unless `--allow-remote` is passed, which only the workflow does. The external trigger uses a separate fine-grained GitHub token (this repository only, Actions read and write) stored in cron-job.org and not in the repo.)
    - [x] 🔎 VERIFY: what counts as "activity" for Supabase's inactivity pause, and that your keep-alive qualifies. (Supabase's docs say a free project is paused after 7 days with too little database activity and that requests through the API count. The keep-alive is a one-row `select` on `documents` through the API, daily (from the external trigger, with GitHub's schedule as backup), and the 30-minute jobs also query the database. Whether a service-role read counts as "user" activity is not stated in the docs and was not observed; confirm over a quiet week that the project does not pause.)

- [x] **5.7 ⚠ Abuse load test** · 2 h · deps: 5.2, 5.4 · **risky: protects your free quota**
  - **Build:** A script that creates ~50 anonymous sessions (with CAPTCHA bypassed in a test environment only) and fires questions concurrently.
  - **Done when:**
    - [x] The global cap trips at the configured number; provider call counts match the counters. (As reported by the project owner, local stack, real Gemini, cap 10, 50 sessions: all 8 checks passed; the global counter moved by exactly 10; 10 embedding calls for 10 spent units and 7 LLM calls for 7 answers, counted independently by a fetch-counting preload; the cooldown phase gave 1 allowed and 2 blocked. `yarn load:abuse`; details in `docs/decisions.md`, 2026-11-13, Task 5.7.)
    - [x] No 5xx storm; blocked requests respond fast. (As reported by the project owner: zero 5xx, other HTTP errors, stream errors or network errors across 53 requests; blocked responses stayed inside the 2-second p95 budget.)
    - [x] You've written down the real capacity numbers and set the global caps to a safe fraction. (Numbers are in `docs/decisions.md`, 2026-11-13: the binding limit is 500 Gemini LLM requests per day, so `limit_global_question` is 250 (50%). As reported by the project owner, applied to the hosted project with `update app_config set value = 250 where key = 'limit_global_question';`. `limit_global_ingest` stays 40. The local stack keeps its default of 200.)

- [x] **5.8 Security audit pass** · 2.5 h · deps: 5.1, 4.10
  - **Build:** Run the full SQL suite, the API checks A1-A15 from DATA_MODEL §7.2 (script them), inspect the client bundle for secrets, review error responses, add basic security headers.
  - **Done when:**
    - [x] All SQL tests pass; all API checks give the expected status. (As reported by the project owner: `security.sql` passed on a fresh `supabase db reset`; `yarn security:api` against `yarn dev` gave 36 passed, 0 failed, 1 skipped (H6, HSTS, production only); against `yarn start` with `--prod` it gave 37 passed, 0 failed, 0 skipped. That covers A1-A15, the controls for each refusal, the header checks and the error-body checks. Details in `docs/decisions.md`, 2026-11-13, Task 5.8.)
    - [x] The dashboard checklist in DATA_MODEL §7.3 is ticked. (As reported by the project owner, hosted project. Also checked on the production URL with `curl.exe -I -L`: CSP, HSTS, `nosniff`, `DENY`, Referrer-Policy, Permissions-Policy present and no `X-Powered-By`. The A1-A15 script is local-only by design, so the hosted API is covered by this checklist and the header check, not by a script run.)
    - [x] No endpoint reveals whether another user's document exists. (As reported by the project owner: checks O2-O5 passed, each comparing someone else's document with a missing one on signed URL, `/api/ingest`, `DELETE /api/documents/[id]` and `/api/ask`, plus A1 for REST by id; the client bundle has 0 findings from `yarn security:bundle` (20 files); `yarn test:e2e --headed` passed 5 of 5 with A4 and A11 added to the isolation test.)

- [x] **5.9 Failure-mode drills** · 2 h · deps: 5.5, 5.2
  - **Build:** Walk the `ARCHITECTURE.md` §5 table: break each dependency on purpose (bad provider key, paused DB, huge file, slow request) and watch the app.
  - **Done when:**
    - [x] Each drill shows a clear user-facing message and a clear log line; nothing hangs. (As reported by the project owner, local stack: all six drills behaved as expected (bad Gemini key on ask and on ingest, both LLMs broken, Supabase stopped, the file drills, and a hung provider), and the full suite (`yarn typecheck`, `yarn lint`, `yarn test`) passed. The drills found one real gap, an unreachable auth service being reported as a missing session, which is fixed. Details in `docs/decisions.md`, 2026-11-13, Task 5.9.)

- [x] **5.10 Structured logging** · 2 h · deps: 5.2
  - **Build:** One structured log line per ask and ingest: request ID, user ID (hashed or truncated), timings, provider used, outcome, refusal path. No document content, no secrets.
  - **Done when:**
    - [x] You can answer "why did this request fail?" from Vercel logs alone. (As reported by the project owner, local stack: each request wrote one JSON line with `outcome`, the model used, timings and, on a failure, the error name and provider codes; the forced fallback (`GEMINI_LLM_MODEL=does-not-exist` with `GROQ_API_KEY` set) showed `failover: true` and the Groq model. Details in `docs/decisions.md`, 2026-11-13, Task 5.10.)
    - [x] A grep for key patterns and document text in the logs finds nothing. (As reported by the project owner: nothing found. Also covered by unit tests that run the routes with distinctive question, passage, title and answer strings and assert none reach any console call, and that error messages stay off the structured line.)

**Slice 5 done:** [x] Global DoD · [x] **Milestone M5 recorded** (recordings waived by the owner) · [x] Now (and only now) the link may go on your CV

---

### UI Slices (U0 to U6): Frontend Redesign (~41 h, rough)

**Goal:** Apply the design in `DESIGN.md` to the working app, one slice at a time, in the order a first-time visitor meets it. The backend is not redesigned; the only backend-adjacent change is a visible-documents query in U2. Estimates are rough placeholders: revisit them after U0.

**How to run each slice:**

- [ ] One new chat per slice, using the UI slice prompt (Prompt 7) with `DESIGN.md` attached and a lean Repomix of just the files that slice touches.
- [ ] After the build, paste screenshots (light, dark, 375 px) back for the critique round. Two or three rounds is normal.
- [ ] If a slice adds a missing pattern to `DESIGN.md`, save the updated file before the next slice.
- [ ] One branch per slice (`slice-u0-foundations`), merged when it passes the Global DoD (section 4) **and** the UI DoD below.

**UI DoD (in addition to the Global DoD):**

- [ ] Existing Playwright tests pass (update any that assumed old behavior).
- [ ] Screenshots saved in light, dark and 375 px.
- [ ] The relevant checks from the `DESIGN.md` sleekness checklist (§9) pass by hand.
- [ ] No new colors, fonts or shadows outside the tokens (`DESIGN.md` §1 and §11).

- [x] **U0 Foundations** · 2 h · deps: 5.10
  - **Build:** The design tokens and Tailwind v4 config in `globals.css` (DESIGN §1); three font families via `next/font/google`, variable and latin-subset, preloading only the serif and the sans (DESIGN §1.3); fixed page title and favicon (DESIGN §2); primitives: Button, Input, Badge, Card, Banner, Skeleton, one `icons.tsx` and `cn` (DESIGN §5); the theme script that sets `data-theme` before paint (DESIGN §3); the reduced-motion base (DESIGN §7).
  - **Verify first:** the Tailwind v4 syntax used in DESIGN §1.2, each font's availability and axes in `next/font/google` for your Next version, and what the `@tailwindcss/turbopack` entry in `package.json` is.
  - **Done when:**
    - [x] The correct typefaces and tab title show on the existing pages, in light and dark, with no flash of the wrong theme on load.
    - [x] Every primitive has been seen in all its variants and states, in light and dark.
    - [x] Existing tests pass and nothing uses colors, fonts or shadows outside the tokens.
  - **Refinements after the first review (done; confirmed working by the project owner locally):**
    - [x] Badges: pulsing removed; soft fill, hairline edge and a distinct glyph per status; no animation (DESIGN §5.4).
    - [x] Banners: redesigned as a framed slip with an icon chip, firmer frame as urgency rises; same props and ARIA roles (DESIGN §5.6).
    - [x] Icons: the whole icon system is Phosphor (`@phosphor-icons/react`, pinned, `/ssr` entry) through the single `components/ui/icons.tsx`; the hand-drawn SVGs are gone and the repo was checked for other icon usage (DESIGN §5.11).
    - [x] App icon: the generic G is replaced by the supplied Groundwork asset as `app/icon.png` and `app/apple-icon.png` (DESIGN §2).
    - [x] Hydration warning: caused by a browser extension (ColorZilla's `cz-shortcut-listen` on `<body>`), not the app. Reproduced in a clean extension-free Chromium only by injecting the attribute; production builds log nothing. No code change, and the root `suppressHydrationWarning` for the theme script stays.

- [x] **U1 Landing, sign-in, sign-up and global pages** · 5 h · deps: U0
  - **Build:** The landing page at `/` for signed-out visitors instead of the redirect, sign-in and sign-up pages, the global 404, error and loading pages, and the waiting page for an unreachable auth service (DESIGN §6.1, §6.2, §6.7, §6.8). Move the Turnstile provider from the `(auth)` layout to the landing page and reserve the widget's height. Update the Playwright flows that assumed the redirect. The eval-numbers strip stays empty until 6.5 produces real numbers.
  - **Built (code complete, reviewed against screenshots at 360, 768 and 1280 px in light and dark):**
    - [x] Landing page at `/` (server component): header, hero with a static specimen (real text from handbook page 3, highlight is the F08 quote), three guarantees, privacy note, footer. The eval strip renders nothing until 6.5.
    - [x] A shared `?doc=&page=&chunk=` link survives: only those three keys, each shape-checked, are carried as `next` through Try demo and Sign in (`lib/auth/shared-link.ts`), with an info banner on the landing page.
    - [x] One `DemoStartProvider` serves the header and hero Try demo buttons (one request, one error place); `CaptchaProvider` gained `slot="manual"` and a `CaptchaSlot`.
    - [x] Sign in and sign up on the primitives: field errors, danger banner, offline state, "Check your email" state, per-route titles, expired-link warn banner.
    - [x] 404, error, `global-error` (own `<html>`, imports `globals.css`, fallback fonts), root and `(auth)` loading shells, and the waiting page with "Still not reachable" memory (`sessionStorage` timestamp, two minutes).
    - [x] Sign out now returns to `/`. `proxy.ts` needed no change: the redirect was only in `app/page.tsx`.
    - [x] New dev-only drill `/dev-states/[state]` (`waiting`, `error`, `loading`, `check-email`); it is a 404 outside `next dev`.
  - **Decisions (see `docs/decisions.md`, 2026-11-15):** the landing page gets its own Turnstile provider and the `(auth)` layout **keeps** one, because sign-in and sign-up also send a token (a pure move would break them), and the signed-in workspace still loads no Turnstile; component tests now exist (jsdom and Testing Library added, replacing the 2026-11-06 "no component tests" decision); new `--paper` and `--paper-ink` tokens (DESIGN §1.1); the captcha slot reserves 20 px below `xl` and 64 px at `xl` (DESIGN §6.1).
  - **Done when (all confirmed by the project owner):**
    - [x] A signed-out visitor sees the landing page at `/`, and Try demo still works end to end with the CAPTCHA. (Landing also reviewed from screenshots at 360, 768 and 1280 px, light and dark.)
    - [x] Shared `?doc=...` links still work. (Link-building logic unit-tested; the `landing` e2e case covers Try demo carrying the link.)
    - [x] The page does not shift when the Turnstile widget loads. (The e2e layout-shift case was fixed after it hung on `networkidle`; the reserved slot was resized after the first screenshot review.)
    - [x] The 404, error, loading and waiting pages are each reached by hand and look designed. (404, error, waiting with and without the retry line, check-email, offline and shared-link states were also reviewed from screenshots.)
    - [x] The updated Playwright tests pass on a preview deployment.
  - **Refinements after the screenshot review (done; confirmed working by the project owner locally):**
    - [x] CTA-to-specimen gap on mobile and tablet cut from about 108 px to about 64 px (slot resized as above).
    - [x] Auth card bottom padding now matches the top (the invisible widget no longer adds spacing).
    - [x] Waiting page: the reserved line now says "This usually takes under a minute." until a retry, so there is no hole and no shift.
    - [x] Wordmark rule is absolutely positioned (the word sits on the header buttons' centre line); the plain header shares the landing container so the wordmark does not move between pages.
    - [x] Specimen: marker after the period, merged source row, hyphenated words kept whole, centered ellipsis; desktop hero top-aligned.
    - [x] Chrome autofill background neutralised in `globals.css` (a transition rule, so the focus ring is untouched).
    - [x] Footnote markers kept with their period so one cannot start a line (mobile).
  - **Tests added:** unit: `shared-link`, `demo-cta-state`, `waiting-retry`. Component (jsdom): `demo-start`, `auth-form`, `waiting`, `eval-strip`. Playwright: `demo-sign-in` updated to start from `/`; new `landing` spec (no redirect, shared link, layout shift, offline, 404). Unit, component and Playwright tests pass, as reported by the project owner. Requires `vitest.config.ts` to include `*.test.tsx`.

- [x] **U2 App shell and workspace layout** · 5 h · deps: U1
  - **Build:** The header with question counter, session chip and theme toggle; the two-column workspace where the shelf and the viewer swap in the right column (DESIGN §4, §6.3); the initial documents fetch on the server through the RLS-scoped client; the demo sample shelf. First verify that your RLS select policy exposes `is_public` rows to anonymous users, then add a visible-documents query (`listOwnDocuments` is own-only today).
  - **Built (code complete, reviewed against screenshots at 360, 768 and 1280 px in light and dark, demo and signed in, plus the viewer open at 1280 px):**
    - [x] Header (`HeaderFrame`, `AppHeader`): sticky 56 px, wordmark, question counter, theme toggle; from `md` the session chip and Sign out. The bottom edge turns on once the page scrolls (an `IntersectionObserver` sentinel). Below `xl` the header uses the same centered `max-w-2xl` width as the page, so the wordmark lines up with the content.
    - [x] Question counter with data before the first answer (backend change, see Decisions): `peek_usage` read-only function, `features/limits/peek-usage.ts`, read on the server in `app/page.tsx`, shown by `QuestionCounter` through `UsageProvider`; each answer publishes the fresher usage. States: normal, zero (warn tone), unavailable ("– left").
    - [x] Three-state theme toggle (System, Light, Dark): `lib/theme/apply-theme.ts` plus `ThemeToggle`, follows OS changes while on System, persists under the existing key.
    - [x] Workspace: two columns from `xl` (`40rem` ask column that never moves, right column sticky at `top-20`), one centered column below. The shelf stays mounted (hidden at `xl`) while the viewer is open; the viewer fades in; the viewer's docking breakpoint moved from `lg` to `xl`; its header row is pinned so Close stays reachable while the page scrolls to the highlight.
    - [x] Initial documents fetch on the server through the RLS-scoped client (`listOwnDocuments` for signed-in users, new `listSampleDocuments` for demo sessions): no loading flash. `DocumentList` takes the server's first read and skips the first client read; states: skeleton rows (when no server data), empty card, danger banner with Try again, warn banner for a stale list, Try again with a pending state.
    - [x] Demo sample shelf (`SampleShelf`): sample documents with the Sample badge and page count, "Uploading needs an account" card, error and empty states.
    - [x] Account section below `md` (`AccountSection`) and the restyled Sign out button; offline banner under the header; workspace-shaped Suspense skeleton.
    - [x] DESIGN.md: new patterns §5.12 to §5.16 (theme toggle, question counter, header scroll edge, Account section, shelf and viewer swap), the header alignment and single-column notes in §4.2, the Button `icon` size, and the §6.8 offline copy now matches §8.
  - **Decisions (see `docs/decisions.md`, 2026-11-15, U2):** a read-only service-role `peek_usage` function rather than a "no counter until the first answer" default; no RLS change was needed (`documents_select` already allows `is_public` rows for every authenticated session, demo included), so no new policy test; the header does not repeat "Create an account" (the demo shelf card carries it, per DESIGN §4.2); Sign out keeps its label while pending (it only disables) so the header does not resize; samples are listed but not openable from the shelf.
  - **Done when (all confirmed by the project owner):**
    - [x] A demo visitor sees the sample documents on first paint, with no shelf loading flash. (Server-rendered; the `demo-sign-in` e2e case checks the heading, a Sample badge and the account card on first paint.)
    - [x] An anonymous visitor sees only the public samples; a signed-in user never sees another user's documents. (`listSampleDocuments` filters `is_public = true` under RLS; the existing `cross-user-isolation` e2e case still passes with the new empty-state text.)
    - [x] If the RLS policy had to change, the whole SQL suite passes and a new test proves anonymous users see only `is_public` rows. (Not applicable: the policy did not change. The SQL suite, including the new `peek_usage` tests, passes after a fresh `supabase db reset`.)
    - [x] The counter, session chip and theme toggle work, and the theme persists across reloads. (Counter checked normal, zero and unavailable by hand; the toggle was checked at several widths after the icon-squeeze fix.)
    - [x] The layout holds at 375 px, 768 px and desktop, and the right column swaps between the shelf and the existing viewer. (Reviewed from screenshots, including the viewer open at desktop width with the pinned header.)
  - **Fixes after the screenshot and test review (done; confirmed working by the project owner locally):**
    - [x] The theme toggle icon was squeezed to a few pixels: the shared `cn` does not resolve conflicting classes, so the button's `h-10 px-4` fought the toggle's `size-9`. Added a proper `icon` Button size, and icons inside buttons no longer shrink.
    - [x] The same `cn` issue hid a conflict on the session chip (`display` utilities fighting on phones); the chip now sits in a wrapper that is hidden below `md`, and the wrappers are centred flex boxes so the chip does not drop out of line.
    - [x] Duplicate "Create an account" buttons removed from the header and the Account card.
    - [x] Sign out lined up with the page edge (it had sat in a fixed-width centred box), and its label no longer changes while pending.
    - [x] Sample rows now have one shape at every width (title, then badge and page count).
    - [x] The tablet header lines up with the content column.
    - [x] The shelf's Try again now shows "Trying…" while the read is pending.
    - [x] The viewer header (title and Close) was scrolled out of view by the scroll to the cited passage; it is now pinned at the card's outer edge, with a hairline and extra scroll padding.
    - [x] `app/page.tsx` called `Date.now()` during render (`react-hooks/purity`); it moved into `lib/documents/initial-documents.ts`.
    - [x] `tests/unit/auth-session.test.ts` expects the new `userId`, and a token with no subject is treated as signed out; the e2e sign-up helper now asserts on the visible copy of the email (it appears in the header and the Account card).
  - **Tests added:** SQL (`supabase/tests/security.sql`): T12i, T15j to T15l (`peek_usage` denied to users, allowed to the service role, reports without spending a unit or creating rows, no row for an unknown user). Unit: `peek-usage`, `initial-documents`, `describeCounter` cases in `ask-usage`, `listSampleDocuments` cases in `list-own-documents`, `auth-session` updated. Component (jsdom): `theme-toggle`, `question-counter`, `document-list-states`, `sample-shelf`. Playwright: `demo-sign-in` (sample shelf and counter on first paint), `cross-user-isolation` (new empty-state text), sign-up helper fix. All pass, as reported by the project owner (lint, typecheck, the full unit suite, a fresh `supabase db reset` and the 11 Playwright cases).
  - **Known gaps, left for the slices that own them:** the composer label and idle line still say "sample documents" for a signed-in user and repeat each other (U3); the viewer below `xl` is still a plain fixed sheet, its page runs to the card's bottom edge and its title and controls keep the old styling (U4); the upload control is still the browser default and the document rows are not restyled (U5).

- [x] **U3 Ask experience** · 8 h · deps: U2
  - **Build:** The composer, example question chips, the streaming answer split into paragraphs, skeletons, footnote-style sources, citation markers that cross-highlight their source card, the refusal card, and the error, limit and offline banners (DESIGN §5.5, §5.6, §6.4). Prefetch the document and chunk (small in-memory cache, about 60 s) when a citation marker is hovered or focused. No popover: the marker and its source card highlight each other instead.
  - **Built (code complete, reviewed against screenshots at 360, 768 and 1280 px in light, the cited answer and the refusal card in dark, the viewer docked at 1280 px and sheeted at 360 px, and the markers on a real phone; no backend or stream-contract change):**
    - [x] Composer (`Composer`): serif `text-read` auto-growing textarea (1 to 4 lines, scrolls after that), Enter submits (ignored while an input method is composing), Shift+Enter adds a line; the submit button sits inside, bottom right; the focus ring is on the container; 56 px at rest; a mono counter past 80% of the limit and an offline note share one always-present helper row, so neither shifts the page. Asking is disabled offline.
    - [x] Example chips (`ExampleQuestions`, `lib/ask-client/examples.ts`): 3 answerable and 1 "Try one it can't answer"; a click asks at once. A unit test checks each chip against `eval/dataset/qa.json` (same text, same answerable flag). Shown for demo sessions and for accounts with no documents of their own.
    - [x] Streaming answer (`AnswerText`, `lib/ask/paragraphs.ts`): split into paragraphs on blank lines; an unfinished `[` is held back only in the last paragraph. Markers are digit-only mono pills with the full "Source n: title, page p" as their accessible name; adjacent markers are grouped with the word before and the punctuation after (`groupCitations`), so a wrapped line never strands "2." on its own. On coarse pointers the marker has a taller hit area and more room between neighbours.
    - [x] Cross-highlight (no popover): hovering or focusing a marker rings its source card, and hovering or focusing a card lights its marker; both carry `aria-current`. The source open in the viewer has a solid marker and a firmer card border.
    - [x] Source cards (`SourceList`): footnote style, numeral, title, `p. N`, a two-line serif snippet, "Open page N". Once the answer is done, the cards for the markers it cites stay under "Sources" and the rest collapse into "Other passages searched (n)" (the `done` event's `citations`, now kept in the reducer); while streaming, or when nothing is cited, all are shown.
    - [x] Skeletons: three answer lines at answer line height (last one 60%) and two source-card shapes, with the "Searching your documents…" and "Writing the answer…" status lines; content fades in over them.
    - [x] Refusal card (`NotFoundNotice`): neutral, serif message, "Try rephrasing…", a collapsed "Closest passages (n)" whose cards open the viewer. No red, no Retry.
    - [x] Banners by tone (the shared `Banner`): danger with Retry for failures, warn for limits and a lost connection, info for the provider fallback (note plus the passages), and for an expired demo session a "Start a new demo" button (it refreshes the page so the server re-checks the session). A partial answer stays, labelled "Incomplete answer". Copy follows DESIGN §8, with curly apostrophes.
    - [x] Prefetch (`lib/viewer-prefetch`): a 60 s in-memory cache that shares requests already in flight and stores successes only, so a viewer Retry always asks again. Hovering or focusing a marker warms the document and chunk lookups; the viewer's own loaders read from the same cache.
    - [x] The idle line moved into the ask panel, which removes the duplicate intro and the "sample documents" label from U2 (the gap listed under U2).
    - [x] DESIGN.md: composer container focus ring, helper row and counter (§5.2), the example chip (§5.2), marker touch sizing (§5.5), and §6.4 notes on layout while streaming, the cited/other split, the open card, marker grouping, small labels and the ask drill.
    - [x] Dev drill (`/dev-states/ask/index`, `/dev-states/ask/<scenario>`, `?chips=1`): the real ask panel against scripted streams (`answer`, `slow`, `refusal`, `refusal-bare`, `empty`, `error-early`, `error-mid`, `fallback`, `limit-daily`, `limit-cooldown`, `limit-global`, `network`, `expired`). A 404 outside `next dev`. `AskPanel` takes an optional `ask` stream, which the app never passes.
  - **Decisions:** refusal and loading copy switched to DESIGN §8 ("I couldn't find that in your documents."); example chips submit on click; the "own documents" flag for the chips is decided on the server and stays until reload; the source list splits cited from other passages only after `done`, so streaming still shows everything (the list shrinks when the answer finishes); a cooldown limit keeps its Retry button, unlike the other limits, because the composer clears on submit; the ask drill is a nested route under `/dev-states/ask/`, beside the existing `/dev-states/[state]` (which takes one segment). See `docs/decisions.md`, 2026-11-16, U3.
  - **Done when (all confirmed by the project owner):**
    - [x] The layout does not shift while a long answer streams. (Nothing above the answer moves; skeletons match the real heights. The source cards below the answer arrive after it, and the list shrinks when `done` arrives; DESIGN §6.4 records this as accepted.)
    - [x] The `aria-live` region announces the answer sensibly, not every token. (Only the short status lines are `role="status"`; the answer itself is not a live region and the wrapper carries `aria-busy`. Checked in the component tests; no screen-reader run was reported.)
    - [x] Each state is reachable and designed: empty, streaming, refusal, error, limit-reached, offline. (All reviewed from screenshots, through the drill for the hard ones.)
    - [x] A citation marker can be focused and activated by keyboard, and highlights its source card. (Markers are buttons; focus lights the card, checked in the component tests and by hand.)
    - [x] A first-time visitor gets to a cited answer in two clicks (the 6.3 criterion). (Try demo, then a chip: the `ask-experience` e2e does exactly this.)
  - **Fixes after the screenshot and test review (done; confirmed working by the project owner locally):**
    - [x] Six equal-weight source cards for a two-line answer: cited cards now lead and the rest are collapsed.
    - [x] "Start a new demo" was an `<a>` to `/` (a `@next/next` lint error, then a warning for `window.location.assign`); it now calls `router.refresh()`.
    - [x] A citation could wrap so "2." sat alone on the next line; markers are grouped with their neighbours, and the full stop sits right after the last marker.
    - [x] The composer placeholder wrapped on a phone (about 100 px tall at rest) and the composer was 64 px on desktop; the placeholder is "Ask a question…" and the composer is 56 px. The four-line cap ignored padding.
    - [x] The skeletons were shorter than the real content; they now match.
    - [x] "Try asking" and "Sources" picked up the global serif heading style; they are small sans labels. The question echo is smaller, so the answer is the largest text.
    - [x] Straight apostrophes in ask copy became curly (DESIGN §1.3).
    - [x] The card for the open source had no marker of its own; it has a firmer border.
    - [x] Markers were too small to tap; a taller hit area and more room on coarse pointers (checked on a real phone).
    - [x] "Other passages I searched" read as "l searched" in Instrument Sans; it is "Other passages searched".
    - [x] My first e2e queried a list that has no name (the region holds the name) and a page-wide alert (Next's route announcer is always on the page); both are scoped to the ask panel.
  - **Tests added:** Unit: `ask-paragraphs` (paragraphs and `groupCitations`), `ask-examples`, `viewer-prefetch-cache`; `ask-answer-state`, `ask-usage` and `ask-request-answer` updated for the new copy, tone, action and `citations`. Component (jsdom): `ask-panel` (idle and chips, the composer keys and counter, offline, streaming paragraphs and markers, cross-highlight, prefetch, invalid markers, refusal, errors, limits, expired session, fallback, cited and other passages). Playwright: new `ask-experience` (chip to a cited answer with a hover highlight; the refusal chip), `sign-up-upload-ask` and `cross-user-isolation` updated. All pass, as reported by the project owner (lint, typecheck, the full unit suite and the Playwright cases; a few auth-dependent cases failed once with a Supabase 504 and passed on rerun).
  - **Known gaps, left for the slices that own them:** the viewer header's title sits about 12 px above the Close button's centre (U4); the disabled Ask button is nearly black in dark mode, from the shared Button style; the marker pill is faint against the page, as DESIGN §5.5 specifies, so revisit it if markers are missed; the chips' "own documents" flag stays stale after an upload until reload.

- [x] **U4 Viewer** · 10 h · deps: U3
  - **Build:** The docked viewer panel on wide screens and a native `<dialog>` sheet below `xl` (DESIGN §4.3, §6.6); the paper skeleton; the highlight wipe; the fallback passage design; a dark-mode treatment for the PDF page without inverting it; focus returning to the citation marker on close. Style the PDF.js text layer and `mark[data-hl]` with the tokens.
  - **Built (code complete, reviewed against screenshots at 360, 768 and 1280 px in light and dark, the docked panel, both sheets, the paper skeleton, the fallback card, the error banners and the text viewer; no backend or contract change):**
    - [x] Shells (`ViewerShell`, `ViewerHost`, `useIsDocked`): one `ViewerPanel` in either a docked `<aside>` from `xl` (fixed height, so skeleton to page never resizes it) or a native modal `<dialog class="viewer-sheet">` below it (bottom sheet below `md`, right-hand sheet from `md`). Escape, a press that starts and ends on the backdrop, and Close all call the same `onClose`, so the URL stays the one source of truth. `ViewerHost` keeps the last open location mounted while the sheet animates out. Body scroll is locked in CSS (`body:has(dialog.viewer-sheet:modal)`).
    - [x] Layout (`ViewerPanel`): pinned header (serif title, Close), then one scroll region holding the note or fallback card, the sticky page toolbar (`ViewerToolbar`) and the page on a `bg-sunken` desk. This also resolves the gaps listed under U2 (the viewer below `xl` was a plain fixed sheet, with its page running to the card's bottom edge and the old title and control styling) and under U3 (the title sitting about 12 px above the Close button's centre). The note line is reserved from the start when a link has a chunk and a viewer is coming, so the toolbar does not move.
    - [x] Paper (`PaperSheet`, `ViewerSkeleton`, `.paper`, `.paper-skeleton`): a page is paper in both themes, with level-1 elevation, a ring and `brightness(0.94)` in dark, never inverted. The skeleton is the 8.5 : 11 rectangle with 8 bars, using the shimmer utility re-based on paper.
    - [x] Highlight wipe (`useHighlightReveal`, `scrollToPassage`, `wipe.ts`): the cited passage is drawn hidden (`data-wipe="pending"`), the viewer's own region scrolls to it (never the window), and once the scroll settles the highlight grows once, left to right, with a per-line stagger. A passage never wipes twice, and a highlight is never left hidden (safety timer). Reduced motion shows it at once.
    - [x] Highlight on paper: new token `--highlight-on-paper`, used by the PDF text layer and the text viewer. The text viewer now sits on the same paper sheet and desk, with `mark[data-hl]`.
    - [x] Fallback passage (`PassageFallback`): the margin-note design, a sunken card with the highlighter-colored rule, a mono label and the line "Shown as text because it couldn't be pinpointed on the page." It replaces the note when shown.
    - [x] States: skeleton while loading, malformed link, not found, lookup failure with Retry, a file type with no viewer, a failed file or page load with Retry, and an unreadable passage. Tones: not found and unreadable passage are warn, retryable failures are danger, and a retryable failure while offline becomes a warn "You're offline" banner (`ViewerFailure`).
    - [x] Focus (`useRestoreFocus`): focus goes to the title on open and back to the control that opened the viewer on close; if that control is gone, to the marker or card with the same `data-citation-chunk` (an attribute added to both buttons).
    - [x] Data seam (`ViewerSource`, `lib/viewer/source.ts`): the one place the viewer reads from, with the real backend as the default. `useChunkPassage` and `useTextPages` take an optional loader. Only the drill passes another source.
    - [x] DESIGN.md: the `--highlight-on-paper` token, a second exception to rule 9 (the flat single-colour layer the wipe animates), the wipe mechanics, the paper-skeleton note and an appendix on the shells, exit, focus and layout.
    - [x] Dev drill (`/dev-states/viewer/index`, `/dev-states/viewer/<scenario>`): the real viewer host against scripted data and a generated 4-page PDF (`public/dev/viewer-sample.pdf`). Scenarios: `highlight`, `fallback`, `fallback-missing`, `other-page`, `no-chunk`, `text`, `text-fallback`, `slow`, `lookup-error`, `lookup-error-hard`, `chunk-error`, `chunk-unavailable`, `pdf-error`, `not-found`, `no-preview`, `invalid`. "Fails once" scenarios count attempts, not calls (StrictMode doubles effects), and every open starts a fresh source. A 404 outside `next dev`.
    - [x] Tests: unit tests for the scroll maths and wipe timing; component tests for the shell (both modes, Escape, backdrop, exit), focus restore and every `ViewerPanel` state, with a small `showModal`/`close` polyfill because jsdom has no modal dialog; the Playwright citation flow (`ask-experience`) now opens the viewer docked at 1280 px (Escape, focus back on the marker) and as a sheet at 768 px (page behind does not scroll, Tab stays inside, Escape, focus back). `cross-user-isolation` follows the new not-found copy through `VIEWER_UNAVAILABLE_MESSAGE`.
  - **Decisions:** the not-found copy is DESIGN §8's ("That document isn't available. It may have been deleted."), kept in `lib/viewer/messages.ts` so the panel and the e2e share one string; `lib/pdf-viewer/messages.ts` is unchanged because its tests assert it. `html { scrollbar-gutter: stable }` is app-wide, so classic-scrollbar platforms keep a blank gutter. Crossing `xl` with the viewer open swaps shells and reloads the page once. Scroll lock is tested by wheeling over the backdrop, not by reading `body`'s computed overflow, which the browser hands to the viewport. See `docs/decisions.md`, 2026-11-17, U4.
  - **Found in review, fixed and confirmed (closing and reopening the viewer repeatedly now always ends on "The cited passage is highlighted."):** the note stayed on "Finding the cited passage…" with the highlight already drawn. Two timing races in `PdfViewer`: a verified highlight check was cleared when PDF.js delivered the same page text twice, and the text-layer callback could run before the ref it reads was updated (worse on a cached document, so a reopen). The check is no longer reset, the ref is updated in a layout effect, and a self-heal verifies drawn highlights after 600 ms.
  - **Known gaps, left for U6 or later:** the fallback card appears after the page renders and pushes it down about 120 px; the keyboard hint under each page is small muted text on the desk (consider screen-reader-only); the PDF canvas is filled with a literal copy of `--paper` (`PAPER_CANVAS` in `pdf-viewer.tsx`), so change both together; `PdfViewer` has no component test (PDF.js needs a canvas), so it is covered by the drill and Playwright; the sheet's exit animation was checked in Chromium only: it relies on `@starting-style` and `allow-discrete`, with a 450 ms timer where they are missing, so look at it in Safari and Firefox during U6.
  - **Done when:**
    - [x] Both modes work with the keyboard alone: open, Tab order, Escape closes, focus returns to the marker, and the background does not scroll while the sheet is open. (Covered by the Playwright flow.)
    - [x] The highlight and the fallback both look right in light and dark, and the PDF page stays readable in dark mode.
    - [x] The viewer works at 375 px. (Checked at 360 px.)
    - [x] The existing viewer tests and the citation Playwright flow pass.

- [x] **U5 Documents** · 6 h · deps: U2
  - **Build:** The dropzone, document rows, status badges, delete dialog, retry notes, toasts, the privacy note next to the upload control, and the cap-reached and paused states (DESIGN §5.7, §5.8, §5.10, §6.5).
  - **Built (code complete, reviewed against screenshots in light and dark at 360, 768 and 1280 px, plus the real signed-in page and phone photos of the hover, focus and drag states; no backend or contract change; lint, typecheck, unit tests and all Playwright specs pass):**
    - [x] Data seam (`DocumentsSource`, `lib/documents/source.ts`, `DocumentsSourceContext`): the one place the shelf, the upload control and the delete button read and write through, with the real backend as the default. Only the drill passes another source. `DocumentsPanel` takes an optional `source` and holds the shared state (the pending upload, the documents last read, the hovered row).
    - [x] Upload control, redesigned from the product (`ShelfStrip`, `UploadPanel`, `use-file-drop`): the stock dashed dropzone was dropped. The shelf holds 10 documents, so it is drawn as ten slots on a shelf line (`SHELF_SLOTS` from the document cap); a document stands in its slot as a spine that is taller and thicker for more pages, green when ready, pulsing while processed, dashed while queued, leaning when failed. The next empty slot lights up when the upload button is hovered or focused, a ghost spine rises while a file is dragged over the page, and an arriving file lands in its slot. The strip is decorative (`aria-hidden`); the caption "{n} of 10 on your shelf", the button (a real file input under a styled label) and the hint line carry everything. A file can be dropped anywhere on the page and a miss never makes the browser open it.
    - [x] Rows (`DocumentRow`, `PendingRow`): title and badge, a 24 px meta line (pages, kind, relative time) with the actions at its right end, one note, the shared 2 px progress line on processing rows, the badge crossfade only on a change after first paint. Retry is `ghost`, Delete is the new `quiet` Button variant. A row for the file being added appears at the top the moment it is chosen and hands over to the real row without a jump. Hovering or focusing a row lifts its spine.
    - [x] Delete (`ConfirmDialog`, `DeleteDocumentButton`): a native `<dialog>` with focus on "Keep it", Escape to cancel, no backdrop-click close, a danger banner inside it on failure (the same button retries), the row removed at once on success, the toast "Document deleted", and focus moved to the "Your documents" heading because the trigger is gone.
    - [x] Toasts (`ToastProvider`, `useToast`): one at a time, 4 s, paused on hover and focus, the live region mounted from the start. Used for "{name} is ready to search." and "Document deleted". Errors, the cap and paused uploads stay banners.
    - [x] States: loading skeleton with a real row's structure, empty (ten empty slots plus the card), load failure with Try again, stale list after a failed refresh or while offline, offline (button unavailable with a note), cap (full strip, unavailable button, warn banner), paused uploads (warn banner, button stays enabled), refused files, a failed ingest (short banner plus the reason on the row), unconfirmed, ingest limit, stuck rows, retry notes, session ended on delete.
    - [x] Try again feedback: "Trying…" stays at least 700 ms, a failed try changes the banner to "Still couldn't …", and a polite live region says so.
    - [x] DESIGN.md: §5.1 (`quiet`), §5.2 (the shelf strip replaces the dropzone), §5.7 (scrim, scroll lock, focus), §5.8, §5.9, §5.10, §6.5, §7, §8 (new copy rows), §11, and an appendix on the seam and the drill.
    - [x] Dev drill (`/dev-states/documents/index`, `/dev-states/documents/<scenario>`): the real shelf against an in-memory source with the real file checks. Scenarios: `mixed`, `empty`, `slow`, `load-error`, `refresh-error`, `stuck`, `retry-notes`, `cap`, `paused`, `scanned`, `ingest-limit`, `delete-error`, `session-ended`. A 404 outside `next dev`.
    - [x] Tests: unit tests for `document-meta` and `shelf`; component tests for the toast, the delete button and dialog (including the scroll-lock width), the upload panel (every state, the page-wide drop, the pending callbacks, the strip caption), the row, and the list (delete, pending row, offline); `document-list-states` updated for the new Try again timing; a new Playwright spec `delete-document` (keyboard only, focus ends on the heading); `sign-up-upload-ask` follows the shorter scanned-PDF banner.
  - **Decisions:** the existing `useOnlineStatus` hook is reused. The existing `lib` strings (cap, paused, failure messages) are kept and DESIGN §8 now quotes them. Hover-reveal for row actions was dropped: it hid the next step on a failed row and did not behave the same across devices. The dialog scrim is a fixed dark veil, not `ink`, which flips in dark mode. Page scroll is locked by releasing the stable gutter and adding its width as padding, because a scrim never covers a scrollbar or a reserved gutter (reproduced in Chromium with classic scrollbars). Only the first dropped file is taken. See `docs/decisions.md`, 2026-11-19, U5.
  - **Found in review, fixed and confirmed:** the dark-mode dialog scrim washed the page out (it used `ink`); the right-hand strip left by the hidden scrollbar stayed bright; "Try again" gave no sign it had run when the read failed at once; the first spine design was full-width tiles that read as a progress bar; the processing spine disappeared in dark mode; the busy hint line wrapped with a stray indent and moved the privacy note; the meta line sat about 8 px lower on rows where Delete shared its line; the cap was stated four times; the scanned-PDF reason was written twice.
  - **Known gaps, left for U6 or later:** the toast is a plain dark slab with no mark, and the dark-mode toast was not seen (DESIGN §3 says "raised surface with ring" and the token only approximates it); the processing spine is a pale grey-green in light mode and is the quietest thing on the shelf; the shelf reserves headroom for the tallest spine, so there is a gap under the heading on a phone; spines are not clickable (a click could scroll to and focus the row); the viewer sheet's scroll lock has the same classic-scrollbar band the delete dialog had; the real drag and drop and the hover and focus states were checked by hand in Chromium only; nothing was checked in Safari or Firefox (the dialog's exit relies on `@starting-style` and `allow-discrete`); when the connection returns the list does not refresh until something polls.
  - **Done when:**
    - [x] Every document status the app has shows its badge and the right note, including the scanned-PDF error.
    - [x] Delete works by keyboard alone: dialog, cancel, confirm, toast. (Covered by the `delete-document` Playwright spec.)
    - [x] The privacy note is visible near the upload control (the 6.3 criterion).
    - [x] The cap-reached and paused states are reached by hand and look designed. (`cap` and `paused` in the drill.)
    - [x] The upload, delete and isolation Playwright tests still pass.

- [x] **U6 Polish and proof** · 5 h · deps: U3, U4, U5
  - **Build:** A dark-mode pass on every screen; the motion pass (DESIGN §7); the responsive pass at 375 px, 768 px and desktop; the accessibility pass with axe (DESIGN §10); the bundle check against the targets (about 100 kB gzipped first-load JS on the landing page, about 170 kB on the app route, PDF.js chunk lazy; these are targets, not measurements; add `@next/bundle-analyzer` as a dev dependency if `next build` doesn't print per-route sizes); the OG image; screenshots and short clips for the README and the demo video.
  - **Built (code complete, reviewed against screenshots in light and dark at 375, 768 and 1280 px; no backend, route or contract change; lint, typecheck, unit tests and all Playwright specs pass, as reported by the project owner):**
    - [x] Verification specs, each a measurement and not a look: `a11y-matrix` (axe on every public page, the ask, documents and viewer drills and the demo workspace, in light and dark at 375 and 1280 px), `layout-and-motion` (no horizontal scroll at 320, 375, 768 and 1280 px; no layout shift outside the sources block while an answer streams; looping animations limited to the documented ones; 44 px targets on a coarse pointer), `keyboard-flow` (demo, ask and citation with the keyboard alone) and an axe scan of the cited answer with the docked viewer in `ask-experience`. Helpers in `tests/e2e/helpers/`. `@axe-core/playwright` 4.14.0 and `playwright-core` 1.64.1 are pinned.
    - [x] What the specs found, fixed: the composer textarea was 40 px tall on touch (now 44 px), the Ask button grew when its label became "Asking…" (`min-w-24`), the viewer sheet's scroll lock left the classic-scrollbar band (it now shares the delete dialog's `html:has(...)` rule and gutter handling, `lib/viewer/scrollbar-lock.ts`), and the arrow-key hint under the page is screen-reader-only on touch devices.
    - [x] Social image (`app/opengraph-image.tsx`, `lib/brand/og.ts`, `lib/brand/site-url.ts`, `metadataBase`, `openGraph`, `twitter`) and `token-sync`, which keeps its colours and `PAPER_CANVAS` equal to the tokens.
    - [x] Bundle check (`scripts/bundle-size.ts`, `yarn bundle:size`): measured and recorded in `docs/decisions.md`; both targets missed, with the reason and a follow-up.
    - [x] README media (`capture.e2e.ts`, only with `CAPTURE=1`): stills in light and dark at 375 and 1280 px, plus live hero shots and clips; drill stills are element shots or cropped so no drill text shows; the dev indicator is hidden.
    - [x] DESIGN.md: rule 9, §2, §5.2, §7, §10 and a U6 appendix.
  - **Decisions:** the title template keeps its pipe (DESIGN §2 follows the layout). The pulsing processing spine stays as the one documented exception to rule 9 and the one-loop rule. `@next/bundle-analyzer` was not used because it does not support Turbopack; a script measures first-load JS instead. The header and the hero both carry "Try demo" and "Sign in" on purpose: the header is sticky, so its pair is the persistent one. See `docs/decisions.md`, 2026-11-21, U6.
  - **Found in review, fixed and confirmed:** the landing stills were taken while the hero button still read "Preparing demo…" and the shelf still before its strip had filled in, and the drill stills included the drills' own text; the text viewer's first highlighted line leaves its 12 px (checked by hand).
  - **§9 sleekness checklist:** ticked by the specs and the screenshot review: item 1 (the CTA does not move when Turnstile loads, in `landing`; demo to first answer in two clicks, in `keyboard-flow`), item 2 (nothing above the sources shifts), item 3 (matched, fallback, text and failure drills, and keyboard only), item 5 (the states the drills force, the rest in U3 to U5) and item 6 (the dark palette, 44 px targets, no horizontal scroll at 320 px). Typographic finish: balance and pretty are global in `globals.css` and the answer paragraphs carry `text-pretty`. Consciously deferred: the Slow 4G walk-through of item 4, the full demo flow on a real phone in item 6 (Slice 6 already says to confirm it there) and the five-second stranger test in item 1.
  - **Known gaps, left for later:** the highlight is the whole cited chunk, so on real documents it can cover a section or a whole page (the handbook's annual-leave section, the one-page FAQ) while the landing specimen shows one phrase; narrowing it to the supporting sentence is a retrieval and highlighting change. Loading the Supabase browser client on demand would take about 68 kB off `/` (see the bundle entry). The dark-mode toast was still not seen. Nothing was checked in Safari or Firefox (the dialog exits rely on `@starting-style`). The viewer's fallback card pushing the page down about 120 px (U4) was not measured. The cause of one failure of the "shared document link survives Try demo" spec was not identified. Spines are still not clickable.
  - **Done when:**
    - [x] Every screen has been checked in light and dark, at 375 px and on desktop. (Every screen by the axe matrix and the overflow checks; the landing page, workspace, ask answer and refusal, viewer, shelf and a 768 px pair by eye.)
    - [x] The whole `DESIGN.md` sleekness checklist (§9) is ticked or consciously deferred. (Three items deferred, listed above.)
    - [x] axe reports no serious or critical violations on the main screens, and demo, ask, citation works with the keyboard alone.
    - [x] Bundle sizes are measured and recorded in `docs/decisions.md`, with a note if a target was missed.
    - [x] The 5.8 API checks and the client-bundle secret inspection are re-run with nothing regressed (the Turnstile provider moved). (`yarn security:api` and `yarn security:bundle`, re-run by the project owner.)
    - [x] Screenshots, a GIF and clips are saved for 6.6 and 6.7.

**UI slices done:** [x] UI DoD ticked for each slice · [x] Clips saved for the README

---

### Slice 6: Ship (~23 h)

**Goal:** Turn a working project into one a stranger understands in five minutes.

**Note:** the UI slices (U0 to U6) run before this slice and absorb most of 6.1, 6.3 and 6.4 and part of 6.8. Here, confirm the acceptance criteria instead of redoing the work, and revisit those estimates.

- [x] **6.1 Accessibility pass** · 3.5 h · deps: Slice 4
  - **Build:** Keyboard-only walkthrough; `aria-live="polite"` on the streaming answer; descriptive labels on citation chips and viewer controls; focus management when the viewer opens and closes; contrast fixes.
  - **Done when:**
    - [x] You can complete demo → ask → citation using only the keyboard.
    - [x] axe reports no serious or critical violations on the main screens.
  - **Note:** mostly covered by U6 (axe, keyboard walkthrough) and the accessibility rules in each UI slice. Confirmed.

- [x] **6.2 Single-document filter** · 2 h · deps: 4.6
  - **Build:** A dropdown to scope a question to one document (passes `p_document_id` to `match_chunks`).
  - **Done when:**
    - [x] A question scoped to document A never returns passages from B. (The same annual-leave question, which both Kestrel & Vane documents answer, returned both titles unscoped, only the Handbook when scoped to the Handbook, and only the FAQ when scoped to the FAQ; `security.sql` T03d asserts it at the SQL level.)
    - [x] Scoping to another user's document ID returns nothing. (A private document's ID sent from a second session gave a one-frame `not_found` with no `closest` and no passages; `ask-route.test.ts` and `security.sql` T03c/T03e cover it.)
  - **Note:** not absorbed by the UI slices. The control goes in the composer built in U3, so do it after U3. Built in two parts: the data and API side (`requestAnswer` takes `documentId`) and the composer's native "Search in" select (reserved row so it never appears late, "Searched in" line on scoped answers, "Search all documents" on a scoped refusal, Retry keeps the question's scope).
  - [x] **UI follow-up:** the dropdown in the composer. It lists only the user's own `ready` documents, falls back to all documents when the selection disappears, and words a scoped `not_found` as "in this document". (Checked in the browser: scoped Handbook and FAQ answers cite only their own document; the request carries `documentId` only when a document is picked; the scoped refusal, "Search all documents", Retry and the reserved row behaved as expected.)

- [x] **6.3 Landing page and demo UX** · 2.5 h · deps: Slice 3
  - **Build:** A clear pitch, "Try demo" button, 3-4 clickable example questions based on the samples (including one deliberately unanswerable), and a visible "what this app guarantees" blurb.
  - **Done when:**
    - [x] A first-time visitor gets to a cited answer in two clicks.
    - [x] The privacy note (don't upload sensitive documents; text goes to AI providers) is visible near the upload control.
  - **Note:** built in U1 to U3, with the privacy note in U5 (done: it sits under the upload button's hint line). Confirm the criteria below.

- [x] **6.4 Responsive check** · 2 h · deps: 6.3
  - **Build:** Review on a phone-sized viewport; fix layout, viewer drawer, and touch targets.
  - **Done when:**
    - [x] Demo flow works on a real phone.
    - [x] No horizontal scrolling on the main screens.
  - **Note:** done in U6. Confirm on a real phone.

- [x] **6.5 Final eval run** · 2 h · deps: 5.5
  - **Build:** Run the eval against the final configuration; save results.
  - **Done when:**
    - [x] The results table (and the previous baseline for comparison) is committed to `eval/results/`. (`retrieval-final.*` and `answers-final.*` next to the baseline files, with the side-by-side in `final-vs-baseline.md`: hit@6 15/15, fact-match 15/15, refusal recall and precision 5/5, retrieval hash identical to the baseline.)
    - [x] You noted what you changed between baseline and final (chunk size, threshold, prompt), since "I improved retrieval from X% to Y% by doing Z" is a strong interview line. (Nothing was tuned: the final run is a regression check with an identical retrieval hash and identical outcomes for all 20 questions. The improvement the committed files do support is refusal recall: gate #1 alone catches 1 of 5 unanswerable questions, gate #1 plus gate #2 catches 5 of 5, with no false refusals. See `final-vs-baseline.md`.)
  - **Note:** once the numbers exist, fill in the eval-numbers strip on the landing page (DESIGN §6.1). Done: `lib/landing/eval-metrics.ts` feeds the strip, and a unit test keeps it in line with `answers-final.json`. The eval's anonymous sign-in needed the CAPTCHA test token added in Task 5.4 before it could run again.

- [x] **6.6 README** · 3.5 h · deps: 6.5
  - **Build:** Pitch, GIF, architecture diagram (from `ARCHITECTURE.md`), security model (RLS, column grants, server-only functions), eval results with method and limitations, limits and why they exist, how to run locally, tradeoffs and known issues, what you'd do next.
  - **Done when:**
    - [x] A stranger can run the project locally from the README alone (test it on a clean clone). (Ticked by the project owner after a partial test on a fresh clone of the public repo: `yarn install --immutable`, `yarn typecheck`, `yarn lint` and `yarn test` (110 test files) pass, and every script, link, the container name and the API port the README names exist and match the repo. Not exercised in that test: `yarn supabase start`, `yarn seed:samples`, `yarn dev`, and `yarn build` (it needs to download Google Fonts; CI runs it). The README now says the first `yarn dev` or `yarn build` needs internet for those fonts.)
    - [x] The README states honestly what doesn't work (scanned PDFs, English only, free-tier limits). (The "Known limitations" section: no OCR, English only, hard limits, free-tier ceilings, citations checked for existence but not support, a small eval, third-party AI providers, GitHub's schedule pause.)
  - **Status:** README written on 2026-11-29, with no screenshots, GIF or video embedded by choice (the live demo link at the top is the visual). No LICENSE file, by choice. The two Groq variables are in `.env.example` and the stray `calls.log` is removed and git-ignored. Confirmed by the owner: `GROQ_API_KEY` is set on Vercel, so LLM failover is live, and the deployed `app_config` equals the migration defaults the README quotes. Optional, not blocking: sizing the global caps (200 questions and 40 ingestions a day, still the migration placeholders) from the real provider quotas.

- **6.7 Demo video** · ~~2 h~~ · **dropped on 2026-11-29**
  - **Why:** the README embeds no media and links no video, because the live demo link is what a visitor should open (decision recorded in `docs/decisions.md`). The 60-second script stays in the private `portfolio-kit.md` in case a recording is ever wanted for a CV or profile.

- [x] **6.8 Final Playwright flows with axe** · 2 h · deps: 6.1
  - **Build:** Add the demo → ask → citation flow and an axe check to the existing Playwright suite.
  - **Done when:**
    - [x] All Playwright tests pass locally and against a preview deployment. (Passes locally, as reported by the project owner. The preview-deployment half is waived by the owner, because the suite is local-only by design: it creates real users, uploads and Gemini calls, requires the always-pass Turnstile key and refuses any non-local Supabase URL, so it cannot run against a deployed preview without loosening that guard. GitHub CI, which runs lint, typecheck, unit tests and the build, was green on the last push; CI does not run Playwright.)
  - **Note:** the axe check lands in U6. Add the demo, ask, citation flow here if it isn't in the suite yet. Nothing was added: the flow was already covered by `ask-experience.e2e.ts` (demo, example chip, cited answer, source cards, citation opens in the viewer, axe on the answer, and the refusal card), `keyboard-flow.e2e.ts` (the same path with the keyboard alone), `sign-up-upload-ask.e2e.ts` (the upload path) and `a11y-matrix.e2e.ts` (axe on every screen, light and dark, phone and desktop). Known gap, accepted: no UI-level e2e for the 6.2 "Search in" control (units and manual checks cover it).

- [x] **6.9 Repo hygiene** · 1.5 h · deps: none
  - **Build:** Move or delete `/spikes` (keep the findings in `docs/`), add a LICENSE, confirm `.env.example`, run `npm audit`, remove dead code and TODOs, add a short "Future work" list (multi-turn, hybrid search, reranking, OCR).
  - **Done when:**
    - [x] A fresh clone builds; `git log` has readable messages; no secrets in history (check, and rotate any key that was ever committed). (Fresh clone with this change applied: `yarn install --immutable`, `yarn typecheck`, `yarn lint` and `yarn test` pass (108 test files, 1643 tests); the production build is covered by GitHub CI, which should be confirmed green on the push of this change. `git log` is mostly conventional; a few untidy old messages were left, no history rewrite. Secrets: all 99 commits scanned, no real credential found, nothing to rotate; the key-shaped strings in two scanner tests are made-up fixtures, confirmed by the owner.)
  - **Done:** `/spikes` removed (code, fixtures, the results zip, its three unit tests and the `spike:*` scripts) with the findings kept in `docs/spikes/` and the code recoverable from the `spikes-archive` tag; the one-off `scripts/u0-token-swap.mjs` removed; no `TODO`, `FIXME` or stray `console.log` found; `.env.example` confirmed and completed with the Groq variables; `yarn npm audit`: no production findings, two moderate dev-only items accepted (see `docs/decisions.md`); the "Future work" list is the README's "What I'd build next"; the unwired log redaction was wired in (see `docs/decisions.md`). No LICENSE, by the owner's choice.

- [ ] **6.10 Cold test with two people** · 2 h (plus waiting) · deps: 6.6
  - **Build:** Send the demo link to two people who haven't seen it and watch (or ask them to record) their first minutes.
  - **Done when:**
    - [ ] You fixed the top three confusions they hit, and noted the rest.
  - **Status:** skipped by the owner on 2026-12-01. The block is left as written and unticked, because the test was not done.

**Slice 6 done:** [x] Global DoD · [x] **Milestone M6 recorded** · [ ] Link added to CV and profile (the owner's)

---

## 3. Order and Risk

### Why this order

1. **Spikes first (Slice 0).** The three things most likely to break the plan (provider access from Nigeria, PDF text on Vercel, highlighting) are all testable in a day or two, while nothing is built on top of them.
2. **Core feature next (Slice 1).** One thin path through every layer exposes integration problems (RLS + pgvector + streaming + anonymous auth) early.
3. **Quality before features (Slice 2).** Refusal and citations are your differentiators. Measure them before building more UI.
4. **The hard UI piece (Slice 3)** before CRUD, so a surprise there doesn't land at the end.
5. **Familiar work in the middle (Slice 4)**, where progress is predictable.
6. **Hardening before exposure (Slice 5)**, then polish.
7. **UI redesign after hardening (U0 to U6).** The design is applied once behavior is stable, so layout work isn't redone when limits or flows change. The order follows what a first-time visitor meets: landing, workspace, ask, citation, then upload.

### Risky tasks and why

| Task                                              | Risk                                                     | Why it's risky                                                                                                | How to find out cheaply                                                           |
| ------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| **0.5** Provider access and limits                | Free tier unavailable, tighter than expected, or changed | It decides the embedding model and dimension, which fix your schema. Free-tier limits and terms change often. | The spike itself: real signup, real calls, deployed and local                     |
| **0.7 / 3.5** Highlighting                        | Text-layer matching fails on real PDFs                   | PDF.js splits text unpredictably; multi-column layouts and hyphenation break naive matching.                  | Spike on 3 layouts; cap the time; fallback panel is designed in                   |
| **2.3** Refusal threshold                         | Similarity scores for answerable vs unanswerable overlap | Thresholds are model-specific and the eval set is small.                                                      | Plot both distributions before building the gate                                  |
| **0.6 / 4.4** PDF extraction and ingest on Vercel | Timeouts, bundling problems, poor extraction             | Serverless limits and library quirks                                                                          | Spike deployed, not just local; set `maxDuration` explicitly                      |
| **0.8 / 1.9** Streaming                           | Responses buffered by the platform                       | Works on localhost, breaks when deployed                                                                      | Deploy the 20-line spike first                                                    |
| **1.2 / 4.10** RLS and isolation                  | A policy gap leaks data                                  | Column grants, restrictive policies, storage policies, and RPC grants are easy to get subtly wrong            | SQL tests from day one; deliberately break a policy once to see the test catch it |
| **5.4 / 5.7** CAPTCHA and abuse                   | Public link drains free quota                            | Free tiers have hard caps and no spending cushion                                                             | Load test with 50 anonymous sessions before sharing                               |
| **4.1** Email confirmation                        | Default email sending is rate-limited                    | A real signup could silently fail                                                                             | Decide the approach in Slice 4, not at launch                                     |
| **U1** Landing and Turnstile move | The CAPTCHA or the entry flow regresses | The landing page gets its own Turnstile provider (the `(auth)` layout keeps one for sign-in and sign-up), `/` stops redirecting, and e2e assumed the redirect | Reserve the widget height; run the demo flow and Playwright on a preview before merging |
| **U3** Streaming ask UI | Layout shifts or noisy screen-reader output while text streams | The core interaction; layout stability and `aria-live` are easy to get subtly wrong | Test with a long streamed answer and the accessibility tree before moving on |
| **U4** Viewer | Docked and sheet modes, dark-mode PDF, text-layer styling | One component serves two modes (focus, scroll lock, Escape); PDF.js text-layer and `mark[data-hl]` CSS; dark mode without inversion | Keyboard-only test; check a real PDF in light and dark. The riskiest UI slice |
| **U5** Documents | A destructive action or an upload state fails silently, or the page misbehaves at the edges | Delete, upload and the cap touch real data; a modal dialog fights the reserved scrollbar gutter; a file dropped on a miss navigates away; a spine strip shows state that must also be in text | Keyboard-only delete spec; test the dialog with classic scrollbars; check every state in the drill; keep the strip decorative and the facts in the list and caption |

### Decision gates (stop and decide before continuing)

- [x] **After 0.5:** which embedding model and dimension? (Blocks task 1.1.)
- [x] **After 0.7:** direct highlight first, or passage panel first?
- [x] **After 2.2:** is baseline hit@k acceptable? (Yes: 15/15 on the 2.2 baseline and again in the 2.8 run. It is at its ceiling, so it can only show a regression. `See docs/decisions.md`, 2026-11-04 and 2026-11-06.)
- [x] **After 2.3:** are the answerable and unanswerable score distributions separable enough? (No: they overlap from 0.6705 to 0.7142, AUC 0.853. A conservative 0.65 floor was chosen and retrieval tuning consciously deferred; see `docs/decisions.md`, 2026-11-05.)
- [ ] **After 5.7:** what are the real global caps?

---

## 4. Definition of Done (every slice)

Copy this list into each slice's pull request description and tick it. **A slice isn't finished until every box is ticked or consciously deferred with a written reason.**

_How this list was applied in this project, including what was deferred and why: `docs/decisions.md`, 2026-12-01._

### Works

- [ ] Every acceptance criterion in the slice's tasks is ticked.
- [ ] The slice works on the **deployed preview**, not only on localhost.
- [ ] Happy path and at least two failure paths were tried by hand.
- [ ] Loading, empty, and error states exist for every new screen.

### Tested

- [ ] New pure logic has Vitest tests (chunker, parsers, validators, gates).
- [ ] Any change to schema, policies, grants, or functions has SQL tests, and the **whole** SQL suite passes.
- [ ] Any new user flow has a Playwright test (from Slice 4 onward).
- [ ] `npm run lint && npm run typecheck && npm test && npm run build` pass and CI is green.

### Errors handled

- [ ] Every external call (Supabase, providers, storage) has a failure path with a user-readable message.
- [ ] No stack traces, SQL errors, or provider messages reach the browser.
- [ ] Inputs are validated on the server (zod), regardless of client checks.
- [ ] No unhandled promise rejections or errors in the server logs during your manual run.

### Clean

- [ ] No console errors or warnings in the browser (including hydration warnings).
- [ ] No leftover `console.log`, commented-out code, or dead files.

### Secrets and security

- [ ] No secrets in the repo, in the client bundle, or in logs; `.env.example` updated if new variables were added.
- [ ] Any new table has RLS enabled and explicit grants; any new function has `REVOKE` from `PUBLIC` and a deliberate `GRANT`.
- [ ] The service-role client is only used in server code that needs it.
- [ ] No endpoint reveals whether another user's data exists.

### Accessibility basics

- [ ] New interactive elements are reachable and operable by keyboard, with visible focus and accessible names.

### Committed and recorded

- [ ] Small, meaningfully named commits; branch merged; tag `slice-N` created.
- [ ] `docs/decisions.md` updated if a design decision changed.
- [ ] README or docs updated for anything a new developer would need.
- [ ] If the slice ends in a demo milestone: the recording is saved (section 6).

---

## 5. Time Estimates

Hours are focused working hours. "Likely" is the sum of the task estimates above. The range reflects the unknowns: the RAG-specific pieces are new to you, and free-tier behavior can surprise you.

| Slice                     | Optimistic |  Likely | Pessimistic | Main source of overrun                                        |
| ------------------------- | ---------: | ------: | ----------: | ------------------------------------------------------------- |
| 0 Foundations and spikes  |         17 |      20 |          24 | Provider signup or limits; PDF library problems on Vercel     |
| 1 Ask the sample          |         24 |      28 |          36 | RLS + pgvector + streaming integration; anonymous auth quirks |
| 2 Honest answers and eval |         15 |      18 |          24 | Poor retrieval needing chunking and prompt iteration          |
| 3 Verify a citation       |         14 |      17 |          26 | Highlight matching on real PDFs; PDF.js worker setup          |
| 4 Your own documents      |         22 |      26 |          34 | Ingestion edge cases; email confirmation; Playwright setup    |
| 5 Public-ready            |         20 |      24 |          30 | CAPTCHA integration; load-test findings; cron setup           |
| 6 Ship                    |         18 |      23 |          28 | README and polish expand to fill available time               |
| **Total**                 |    **130** | **155** |     **202** |                                                               |

**UI slices U0 to U6 (added later, not in the totals or calendar below):** optimistic 33 h, likely 41 h, pessimistic 59 h. These are rough; revisit them after U0. Slice 6 should shrink a little because 6.1, 6.3, 6.4 and 6.8 are partly absorbed.

**Calendar translation** (at the _likely_ total, adding about 30% buffer for the unexpected, roughly 200 h):

| Pace                 | Focused hours/week | Approximate duration |
| -------------------- | -----------------: | -------------------: |
| Part-time            |              15-20 |          10-13 weeks |
| Serious side project |              25-30 |            7-8 weeks |
| Full-time            |              35-40 |            5-6 weeks |

**If you have a hard deadline:** work backwards from **Milestone M5**. Slices 0-5 are the minimum shippable project (about 132 h at the likely estimates, a little less if you take some of the cuts below). Slice 6 is what makes it impressive, so budget at least the README (6.6) even in the tightest version.

### What to cut if time runs out (in this order)

| #   | Cut                                                                    |              Saves | Cost of cutting                                                |
| --- | ---------------------------------------------------------------------- | -----------------: | -------------------------------------------------------------- |
| 1   | 6.4 Responsive polish                                                  |               ~2 h | Mobile experience is rougher; most reviewers use desktop       |
| 2   | 5.10 Structured logging (keep basic logs)                              |               ~1 h | Harder debugging                                               |
| 3   | 6.3 Landing page polish (keep a minimal button and example questions)  |             ~1.5 h | Less polished first impression                                 |
| 4   | 3.7 Text/Markdown highlighting (just show the passage)                 |               ~2 h | `.md`/`.txt` citations are less impressive                     |
| 5   | 6.2 Single-document filter                                             |               ~2 h | One fewer feature (a "should", not a "must")                   |
| 6   | 5.9 Failure drills (do two or three, not all)                          |               ~1 h | Less proof of resilience                                       |
| 7   | 2.8 Eval v2 automation (grade answers by hand and record the table)    |             ~1.5 h | Eval is less repeatable                                        |
| 8   | 5.5 LLM failover (show sources with a "can't answer now" note instead) |               ~3 h | Demo is more fragile when the primary provider is rate-limited |
| 9   | txt/md upload support (PDF only)                                       | ~4 h across slices | Fewer file types; update README to say so                      |

**Never cut:** the SQL security tests, the isolation test (4.10), refusal behavior (2.4-2.5), citation validation (2.6), usage limits and CAPTCHA (5.2, 5.4), the eval write-up (6.5), and the README (6.6). Those are what distinguish this from a template clone.

---

## 6. Demo Milestones

Record each one (screen capture or GIF). Keep them in a private folder; M3, M5, and M6 feed the README and your applications.

- [x] **M0: End of Slice 0 · Private.** Screenshot of the deployed skeleton plus the three spike findings (`docs/spikes/`). _Shows: you de-risked before building. Good for your own morale and a "decisions" section in the README._ (The screenshot is waived by the owner, 2026-12-01; the spike findings are in `docs/spikes/`.)
- [x] **M1: End of Slice 1 · Show a friend.** 30-second clip: click Try demo → ask a question about the sample → answer streams in → sources listed with pages. _First proof the core works end to end on a deployed URL._
- [x] **M2: End of Slice 2 · Show a technical friend.** Two clips: an answerable question with citation chips, and an unanswerable one returning "I couldn't find that". Plus a terminal screenshot of the eval table. _Shows measurement, not vibes._
- [x] **M3: End of Slice 3 · Your best clip.** 60 seconds: ask → click citation → the PDF opens at the page with the passage highlighted → then a case where the fallback panel appears. _This is the hero demo; lead your README with it._
- [x] **M4: End of Slice 4 · Show someone non-technical.** Sign up → upload → watch status → ask → delete. Include the scanned-PDF error. Add a short capture of the Playwright isolation test passing. _Proves the app works for real users and that user A can't see user B._
- [x] **M5: End of Slice 5 · Safe to publish the link.** Clips of: the limit message and remaining-questions counter, the CAPTCHA, a provider failure falling back gracefully, and the load-test summary. _Only after this may the URL go on your CV._ (The recordings are waived by the owner, 2026-12-01. What they stand for is in place, per the ticked Slice 5 tasks: usage limits and the counter, CAPTCHA, LLM failover, the abuse load test and the security audit.)
- [x] **M6: End of Slice 6 · Launch.** README with eval numbers (the cold-test feedback part was dropped with 6.10, skipped by the owner). _Add to your CV, GitHub profile, and applications._

---

## Start Here

- [x] Do **0.1 → 0.2 → 0.3** (about 4.5 h) to get a deployed skeleton.
- [x] Then do **0.5** (provider spike) before anything else. Its result decides the schema, and it's the task most likely to force a change of plan.