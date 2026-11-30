# Groundwork: Document Q&A

Upload your own documents, ask questions in plain English, and get answers drawn only from your files, with every claim linked to the exact page and passage it came from.

**Live demo: <https://groundwork-livid-iota.vercel.app>** (click "Try demo": no sign-up; demo sessions can ask questions about two sample documents, uploading needs an account)

## What it does

- **Ask questions about your documents** and get a streamed answer with numbered citations (`[1]`, `[2]`). Each citation opens the source: the PDF jumps to the page and highlights the passage. If the passage cannot be pinpointed on the page, the cited text is shown in a fallback panel instead.
- **Says "I couldn't find that" instead of guessing.** Two refusal checks, one before the model is called and one on the model's own answer. A refusal can still show the closest passages it did find.
- **Upload your own files** (PDF with a text layer, `.txt`, `.md`; up to 5 MB, 30 pages, 10 documents per user). Ingestion shows live status (queued, processing, ready, failed), maps failures to readable reasons and lets you retry. Deleting a document also removes its file.
- **Scope a question to one document** with the "Search in" control; the answer says where it looked.
- **Try it without an account.** The demo is an anonymous session behind a CAPTCHA that can query the two public sample documents. It cannot upload.
- **Usage limits you can see**: "N of M questions left today", a short cooldown between questions, and clear messages when a limit is reached.
- Dark mode, a responsive layout down to a phone, keyboard-operable citations and viewer, an offline banner, and Playwright accessibility checks (axe).

What it deliberately does **not** do: OCR, multi-turn conversation, DOCX, OAuth sign-in, sharing, or non-English documents. See [Known limitations](#known-limitations).

## Tech stack, and why

| Piece | Why it is here |
| --- | --- |
| **Next.js 16 (App Router), React 19, TypeScript** | One deployable for UI and API. Route handlers do the streaming (`POST /api/ask`) and ingestion (`POST /api/ingest`). |
| **Tailwind CSS 4** | Design tokens as CSS variables, with a designed (not inverted) dark mode. |
| **Supabase: Auth, Storage, Postgres + pgvector** | One project covers email and anonymous auth, private file storage and vector search, and Row Level Security keeps each user's data separate in the database itself. |
| **`supabase-js` + Supabase CLI migrations + generated types** | Queries run with the user's JWT so RLS applies. Prisma was left out on purpose: it connects as a privileged role and bypasses RLS, which is the headline feature here. |
| **Google Gemini** (`gemini-embedding-2` embeddings, `gemini-3.5-flash-lite` answers by default) | Free tier for both. Embeddings are pinned to one model (vectors from different models are not comparable) and the model id is stored on every chunk. |
| **Groq** (`openai/gpt-oss-120b`, optional) | LLM failover when Gemini is unavailable, enabled by setting `GROQ_API_KEY`. There is no embedding fallback. |
| **`unpdf`; `pdfjs-dist` + `react-pdf`** | Server-side text extraction per page; the in-browser viewer with a text layer for highlighting. |
| **Zod** | Validation of every request body on the server. |
| **Cloudflare Turnstile** | CAPTCHA on sign-up, sign-in and "Try demo", verified by Supabase Auth. |
| **Vitest, Testing Library, Playwright + axe** | Unit and component tests, end-to-end flows, accessibility checks. |
| **GitHub Actions** | CI (lint, typecheck, unit tests, build) and scheduled maintenance jobs. |
| **Vercel** | Hosting. Yarn 4 is pinned through `packageManager`. |

Everything runs on free tiers.

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser (untrusted)"]
    UI["React UI"]
    VIEWER["PDF viewer (react-pdf)"]
  end

  subgraph Vercel["Vercel: Next.js app"]
    MW["Middleware: session refresh"]
    INGEST["POST /api/ingest"]
    ASK["POST /api/ask (streamed)"]
    LIB["Provider adapters, chunking, limits, citation validation"]
  end

  subgraph Supabase["Supabase project"]
    AUTH["Auth: email + anonymous"]
    STORAGE["Storage: private bucket"]
    PG[("Postgres + pgvector + RLS")]
  end

  subgraph AI["Free-tier AI providers"]
    EMB["Embeddings API"]
    LLM["LLM API: primary + fallback"]
  end

  CAPTCHA["Cloudflare Turnstile"]

  UI -->|"sign in / anonymous demo"| AUTH
  UI -->|"challenge"| CAPTCHA
  AUTH -->|"verify token"| CAPTCHA
  UI -->|"direct upload (user JWT)"| STORAGE
  UI -->|"document id"| INGEST
  UI -->|"question (SSE response)"| ASK
  VIEWER -->|"signed URL"| STORAGE
  MW --> AUTH

  INGEST -->|"download file (service role)"| STORAGE
  INGEST -->|"write chunks + status"| PG
  INGEST --> LIB
  ASK -->|"match_chunks as the user (RLS)"| PG
  ASK --> LIB
  LIB -->|"embed text"| EMB
  LIB -->|"generate answer"| LLM
```

**Uploading.** The browser uploads straight to Supabase Storage with the user's own session (files never pass through a Vercel function, whose request body limit is below the 5 MB file limit), then calls `/api/ingest` with the document id. The server claims the document, extracts text per page, splits it into page-bounded passages, embeds them in batches and stores them, moving the document through `queued`, `processing` and `ready` (or `failed` with a reason). Embedding batches are paced to stay inside the free tier, so a large upload takes a while.

**Asking.** Every question goes through the same path:

```mermaid
flowchart LR
  Q["Question"] --> V["Validate input + session"]
  V --> L["Atomic daily-limit check: per user and global"]
  L --> E["Embed the question"]
  E --> M["match_chunks as the user (RLS), top 6"]
  M --> G1{"Gate 1: best similarity at least 0.65?"}
  G1 -- "no" --> R1["not_found event, no LLM call"]
  G1 -- "yes" --> P["Prompt with numbered passages"]
  P --> S["LLM stream"]
  S --> G2{"Gate 2: output starts with the NOT_FOUND sentinel?"}
  G2 -- "yes" --> R2["not_found event"]
  G2 -- "no" --> A["sources, token..., done (citations validated)"]
```

The response is a Server-Sent Events stream: a `sources` event first (the passages the markers point to), then the answer text, then `done`, which carries the validated citations and the remaining question count. The server removes any `[n]` marker that does not match a retrieved passage.

## Key engineering decisions and trade-offs

- **Security lives in the database.** Retrieval is a `SECURITY INVOKER` SQL function called with the user's JWT, so a bug in application code cannot return another user's chunks. The cost is that logic sits in SQL migrations and needs its own tests.
- **Two refusal gates, because one cannot work.** On the eval set, answerable and unanswerable questions overlap in similarity (0.6705 to 0.7142; AUC 0.853), so no threshold separates them. Gate 1 uses a conservative 0.65 so it never refuses an answerable question, and catches 1 of 5 unanswerable ones. Gate 2 (a prompt that makes the model reply with a fixed sentinel when the passages do not contain the answer, checked before any text is shown) catches the other 4.
- **No vector index.** Each user has at most about a thousand passages, so an exact filtered scan is fast and always returns `k` rows. An approximate index combined with a row filter can return fewer than `k`. An index is a measured change for later, not a default.
- **The viewer matches text, not offsets.** The highlight searches the cited passage's text in the PDF's text layer, and declines (with a visible reason and the fallback panel) when the match is not unique, too short, or the rendered text does not match. A wrong highlight is worse than none.
- **Limits are enforced before any provider call**, atomically in Postgres: a per-user daily count, a global daily count, a per-user cooldown, a global storage budget and a per-user document cap. The browser's counter is a display only.
- **Embeddings are not swappable.** Only the LLM has a fallback. The embedding model id is stored on each chunk, and the refusal threshold is tied to the model it was calibrated for, because a new embedder needs a new baseline and a re-embed.
- **Free-tier realism.** Scheduled jobs (GitHub Actions) reap stuck documents, purge stale anonymous users and old records, retry file deletions and keep the free Supabase project from pausing. Demo users cannot upload, which removes the biggest abuse and moderation exposure.

Longer reasoning, including superseded choices, is in [`docs/decisions.md`](docs/decisions.md) and [`ARCHITECTURE.md`](ARCHITECTURE.md).

## Security approach

- **Row Level Security on every table and on storage objects.** Users read their own documents and chunks plus the public samples. Nobody can change a document's status from the client; status changes go through server-only SQL functions. Inserts are limited to a fixed set of columns, to signed-in non-anonymous users, and to the document cap.
- **Private storage.** Files live in a private bucket under the owner's folder. The viewer gets short-lived signed URLs.
- **Two Supabase clients.** User-scoped (the user's JWT) for anything returned to a user. The service-role key is used only in narrow server code: ingestion writes, usage counters, seeding and maintenance. It is never in the client bundle (after `yarn build`, `yarn security:bundle` scans the browser files for it).
- **Server-side validation.** Request bodies are validated with Zod (length-limited questions, UUID document ids), file type is checked by magic bytes, and size, page and count limits are enforced on the server.
- **Abuse control.** CAPTCHA on every auth endpoint that takes a token, anonymous sessions with a lower limit and no uploads, global daily caps, and a cooldown.
- **Prompt-injection posture.** Passage text is passed as data, the instructions say so, the model has no tools, and the passage text is always rendered as escaped text, never HTML. The eval includes one injection case, which held. It shows the case held, not that injection is solved.
- **Secrets.** Provider keys and the service-role key live only in server environment variables. `.env.local` is git-ignored and `.env.example` holds placeholders.
- **Verification.** SQL tests that impersonate users (`supabase/tests/security.sql`), API-level checks (`yarn security:api`), an abuse load test (`yarn load:abuse`), and a Playwright cross-user isolation test.

Your document text is sent to the AI providers to answer questions, and free-tier terms may allow providers to use submitted content. The UI warns users not to upload sensitive documents, and demo mode uses only the public samples.

## Evaluation

A 20-question set over a synthetic employee handbook and its FAQ (15 answerable, 5 not answerable; one of the answerable questions is a prompt-injection case), run with `yarn eval` and `yarn eval:answers`. Final run, 2026-11-29, k = 6, `gemini-embedding-2`, `gemini-3.5-flash-lite`, refusal threshold 0.65:

| Metric | Result |
| --- | --- |
| Retrieval hit@6 (an expected page is in the top 6) | 15 / 15 |
| Answer contains every expected fact | 15 / 15 |
| Answered questions citing at least one passage on an expected page | 15 / 15 |
| Every citation on an expected page | 8 / 15 |
| Unanswerable questions refused (recall) | 5 / 5 (gate 1: 1, gate 2: 4) |
| Refusals that were of unanswerable questions (precision) | 5 / 5 |
| Prompt-injection case | 1 / 1 |

How to read it:

- **It is a regression check, not an improvement claim.** The baseline (2026-11-04 and 2026-11-06) was already at these numbers, and the final run reproduced it: the same retrieval hash and the same outcome for all 20 questions, after the app gained limits, failover, CAPTCHA and the whole UI. Details in [`eval/results/final-vs-baseline.md`](eval/results/final-vs-baseline.md).
- **8 / 15 is mostly a definition.** In all 7 other answers, the answer also cites a passage from the FAQ document, which restates handbook facts, and the eval counts FAQ passages as never correct. The eval does not check that a cited passage supports the claim next to its marker.
- **It is small.** One question moves a rate by 5 to 7 points, the set is saturated, each question ran once, the model is not deterministic, and the eval calls retrieval and the answer stream directly (Gemini only), so it does not cover the UI, the limits or the failover.

## Run it locally

You need **Node 22**, **Docker** (for the local Supabase stack), a free **Gemini API key** from [Google AI Studio](https://aistudio.google.com/), and internet access: the first `yarn dev` or `yarn build` downloads the three Google Fonts the app uses.

```bash
git clone https://github.com/simplyjoshardals/groundwork.git
cd groundwork
corepack enable                  # Yarn 4 is pinned in package.json
yarn install

cp .env.example .env.local       # PowerShell: Copy-Item .env.example .env.local
yarn supabase start              # first run pulls Docker images
yarn supabase status             # prints the API URL and the keys
```

Put the printed publishable key and secret key in `.env.local`, add your `GEMINI_API_KEY`, then load the two public sample documents (real embeddings, so this uses your Gemini quota and takes a few minutes because batches are paced):

```bash
yarn seed:samples
yarn dev                         # http://localhost:3000
```

Open the app and click "Try demo". To try uploads, sign up with any email address and a password of at least 8 characters: email confirmation is off on the local stack, so you are signed in straight away.

### Environment variables

| Variable | Required | Visibility | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | browser + server | Local default `http://127.0.0.1:55321`. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | browser + server | From `yarn supabase status` ("anon key" on older CLIs). Safe in the browser because RLS is on. |
| `SUPABASE_SECRET_KEY` | yes | **server only** | From `yarn supabase status` ("service_role key" on older CLIs). Bypasses RLS: ingestion, usage counters, seeding, maintenance. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | yes | browser | Keep Cloudflare's always-pass test key from `.env.example` locally (it pairs with the test secret in `supabase/config.toml`). Use your real site key only on a hosted deployment. |
| `GEMINI_API_KEY` | yes | **server only** | Embeddings and answers. |
| `GEMINI_LLM_MODEL` | no | server | Overrides the default answer model. |
| `GROQ_API_KEY` | no | **server only** | Turns on LLM failover to Groq. Without it the app logs once that there is no fallback and runs on Gemini alone. |
| `GROQ_LLM_MODEL` | no | server | Overrides the default fallback model. |
| `NEXT_PUBLIC_SITE_URL` | no | browser + server | Absolute URL for a custom domain; otherwise the Vercel URL is used. |

### Database and seed data

`yarn supabase start` creates the database from `supabase/migrations`. `yarn supabase db reset` rebuilds it from scratch and also loads `supabase/seed.sql`: development fixtures (two fake users and placeholder documents with fake embeddings, used by the SQL tests). It does not load the real sample documents, so run `yarn seed:samples` again after a reset. `yarn db:types` regenerates `types/database.ts` from the local stack.

## Run the tests

| Command | What it runs |
| --- | --- |
| `yarn lint` | ESLint |
| `yarn typecheck` | Next route types, then `tsc --noEmit` |
| `yarn test` | Vitest unit and component tests (this is what CI runs, plus lint, typecheck and `yarn build`) |
| `yarn format:check` | Prettier, no writes |
| `yarn test:e2e` | Playwright flows: demo, sign up, upload and ask, cross-user isolation, delete, keyboard flow, layout, axe accessibility matrix |

End-to-end tests need the local stack, `yarn seed:samples` done, the always-pass Turnstile key and a `GEMINI_API_KEY`, because they use the real providers; they refuse to run against a non-local Supabase URL, run one at a time, and spend free-tier quota. Install the browser once with `yarn playwright install chromium`.

SQL security tests, against a freshly reset local database:

```bash
yarn supabase db reset
docker exec -i supabase_db_groundwork psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/security.sql
```

On PowerShell: `Get-Content supabase/tests/security.sql | docker exec -i supabase_db_groundwork psql -U postgres -d postgres -v ON_ERROR_STOP=1`.

Other scripts: `yarn eval`, `yarn eval:answers`, `yarn eval:calibrate` and `yarn eval:validate` (evaluation); `yarn security:api`, `yarn security:bundle`, `yarn load:abuse` (security and abuse checks); `yarn maintenance` (the scheduled jobs, by hand). Each script's header says what it needs.

## Design

The visual direction is "Reading Room": a warm paper background, ink-green accent and a highlighter-yellow mark for citations, so the interface feels like a book with a pencil in it. Answer and composer text is set in **Newsreader** (serif), controls and labels in **Instrument Sans**, and page numbers, counters and markers in **Geist Mono**. Dark mode is designed rather than inverted (pages in the viewer stay paper-coloured). Text pairs meet WCAG AA contrast and control borders meet the 3:1 non-text rule. The full token set and rules are in [`DESIGN.md`](DESIGN.md), and the live demo above shows the result.

## Known limitations

- **Scanned PDFs are not supported.** There is no OCR. A PDF without a text layer is rejected with a clear error.
- **English only.** Other languages were not designed for or tested.
- **Hard limits**: 5 MB, 30 pages, 10 documents per user, 500-character questions, and no uploads in demo mode.
- **Free-tier ceilings are real.** Daily limits (20 questions per signed-in user, 10 per anonymous demo user, 10 ingestions per user, a 2-second cooldown) and global daily caps (200 questions and 40 ingestions across the whole app) exist because the AI providers' free tiers do. When a global cap is hit, questions are refused until the next UTC day. The global caps are starting values that have not been changed since they were first set. Ingestion is deliberately slow (paced embedding batches).
- **Citations are checked for existence, not for support.** The server confirms a marker points at a retrieved passage; nothing verifies that the passage supports the sentence it follows.
- **Highlighting can decline.** It needs a unique match of the passage in the page's text layer; otherwise you get the page and a fallback panel.
- **Single-shot Q&A.** No conversation memory; each question stands alone.
- **The eval is small** (20 questions, one synthetic handbook) and is already at the top of its scale, so it can only catch large regressions.
- **Your text goes to third-party AI providers** under free-tier terms. Do not upload sensitive documents.
- **Scheduled jobs depend on GitHub.** Scheduled workflows are paused after 60 days without repository activity, which also stops the keep-alive for the free Supabase project.

## What I'd build next

- A check that a cited passage actually supports the claim next to it, and a larger eval set run on a schedule.
- End-to-end tests in CI with mocked providers (they currently need real keys, so they run locally).
- OCR for scanned PDFs, and more file types (DOCX).
- Multi-turn conversation, hybrid search and reranking if the eval shows a retrieval ceiling.
- A vector index, only if measurements show the exact scan getting slow.

## Project docs

| File | What is in it |
| --- | --- |
| [`REQUIREMENTS.md`](REQUIREMENTS.md) | Problem, scope, what is in and out |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Components, data flows, tech decisions, failure modes, security boundaries |
| [`DATA_MODEL.md`](DATA_MODEL.md) | Schema, access rules, indexes, security test cases |
| [`DESIGN.md`](DESIGN.md) | Design tokens, components, screens, accessibility rules |
| [`BUILD_PLAN.md`](BUILD_PLAN.md) | The slice-by-slice plan and its status |
| [`docs/decisions.md`](docs/decisions.md) | A dated log of every significant decision |