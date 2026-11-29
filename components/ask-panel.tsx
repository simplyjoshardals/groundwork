"use client";

import { useRouter } from "next/navigation";
import { useEffect, useReducer, useRef, useState } from "react";
import { AnswerText } from "@/components/answer-text";
import { Composer } from "@/components/composer";
import { useDocumentScope } from "@/components/document-scope-context";
import { ExampleQuestions } from "@/components/example-questions";
import { NotFoundNotice } from "@/components/not-found-notice";
import { SourceList } from "@/components/source-list";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useUsage } from "@/components/usage-context";
import {
  askReducer,
  describeFailure,
  initialAskState,
  requestAnswer,
} from "@/lib/ask-client";
import { findScopeOption, type ScopeOption } from "@/lib/documents/scope";
import { useOnlineStatus } from "@/lib/net/use-online-status";
import { prefetchSource } from "@/lib/viewer-prefetch";
import type { AskStreamEvent, StreamSource } from "@/types/ask-stream";

/**
 * Where answers come from. The real one is `requestAnswer`; the dev drill
 * swaps it. `documentId` scopes the question to one document (Task 6.2); the
 * panel sets it from the composer's "Search in" select.
 */
export type AskStream = (
  question: string,
  options: { signal: AbortSignal; documentId?: string },
) => AsyncIterable<AskStreamEvent>;

const IDLE_LINE =
  "Ask about the documents on the shelf. Every claim comes with a source you can open.";

/**
 * Composer, example chips, streamed answer, source cards and every notice for
 * one conversation turn (DESIGN 6.4). The server re-validates everything; the
 * length limit in the composer is only quick feedback. `onOpenSource` is
 * called when a marker or a card's button is used. `showExamples` is true for
 * the demo and for accounts with no documents of their own (it is decided on
 * the server and does not change until the page reloads).
 */
export function AskPanel({
  onOpenSource,
  openChunkId = null,
  showExamples = false,
  ask: stream = requestAnswer,
}: {
  onOpenSource: (source: StreamSource, trigger: HTMLElement) => void;
  openChunkId?: string | null;
  showExamples?: boolean;
  ask?: AskStream;
}) {
  const [state, dispatch] = useReducer(askReducer, initialAskState);
  const [activeMarker, setActiveMarker] = useState<number | null>(null);
  // Task 6.2: the document the next question is scoped to. A selection whose
  // document was deleted or is no longer ready resolves back to "all".
  const { options: scopeOptions, candidates } = useDocumentScope();
  const [selectedScope, setSelectedScope] = useState<string | null>(null);
  const scope = findScopeOption(selectedScope, scopeOptions);
  const abortRef = useRef<AbortController | null>(null);
  const { publish } = useUsage();
  const online = useOnlineStatus();
  const router = useRouter();

  // The header counter shows the fresh budget that arrives with each answer.
  useEffect(() => {
    if (state.usage !== null) publish(state.usage);
  }, [state.usage, publish]);

  // Stop an in-flight request when the panel goes away.
  useEffect(() => () => abortRef.current?.abort(), []);

  const busy = state.status === "loading" || state.status === "streaming";

  /**
   * `target` is the document to search: the current selection by default, or
   * what a retry or "Search all documents" passes (`null` is all documents).
   */
  async function ask(question: string, target: ScopeOption | null = scope) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setActiveMarker(null);
    dispatch({ type: "submit", question, scope: target });

    try {
      for await (const event of stream(
        question,
        target === null
          ? { signal: controller.signal }
          : { signal: controller.signal, documentId: target.id },
      )) {
        dispatch({ type: "event", event });
      }
    } catch (error) {
      // Our own abort (unmount or a newer question): nothing to show.
      if (controller.signal.aborted) return;
      console.error(
        "[ask] request failed:",
        error instanceof Error ? `${error.name}: ${error.message}` : "unknown",
      );
      dispatch({ type: "failed", failure: describeFailure(error) });
    }
  }

  const idle = state.status === "idle";
  const waiting =
    state.status === "loading" ||
    (state.status === "streaming" && state.answer === "");
  const sourcesPending = busy && state.sources === null;
  const notice = state.notice;

  // Once the answer is done, show the passages it cites and tuck the rest
  // away. Before that (and when nothing is cited) every passage is shown.
  const all = state.sources ?? [];
  const citedMarkers = state.status === "done" ? state.citations : null;
  const cited =
    citedMarkers && citedMarkers.length > 0
      ? all.filter((source) => citedMarkers.includes(source.marker))
      : all;
  const others = all.filter((source) => !cited.includes(source));

  return (
    <section aria-label="Ask" className="flex flex-col gap-6">
      <Composer
        onSubmit={(question) => void ask(question)}
        busy={busy}
        offline={!online}
        scope={{
          options: scopeOptions,
          candidates,
          value: scope?.id ?? null,
          onChange: setSelectedScope,
        }}
      />

      {idle ? (
        <div className="flex flex-col gap-4">
          <p className="text-pretty text-muted">{IDLE_LINE}</p>
          {showExamples ? (
            <ExampleQuestions
              onAsk={(question) => void ask(question)}
              disabled={busy || !online}
            />
          ) : null}
        </div>
      ) : (
        <div aria-busy={busy} className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <h2 className="max-w-[36rem] font-serif text-base text-muted">
              {state.question}
            </h2>
            {state.scope ? (
              <p className="max-w-[36rem] text-xs text-muted">
                {busy ? "Searching in" : "Searched in"} {state.scope.title}
              </p>
            ) : null}
          </div>

          {waiting ? (
            <div className="flex flex-col gap-3">
              <p role="status" className="text-sm text-muted">
                {state.status === "loading"
                  ? state.scope
                    ? "Searching this document…"
                    : "Searching your documents…"
                  : "Writing the answer…"}
              </p>
              <AnswerSkeleton />
            </div>
          ) : null}

          {state.answer !== "" ? (
            <div className="flex flex-col gap-2">
              {state.status === "error" ? (
                <p className="text-xs text-muted">Incomplete answer</p>
              ) : null}
              <AnswerText
                text={state.answer}
                sources={state.sources}
                streaming={state.status === "streaming"}
                activeMarker={activeMarker}
                openChunkId={openChunkId}
                onHighlight={setActiveMarker}
                onPrefetch={prefetchSource}
                onOpenSource={onOpenSource}
              />
            </div>
          ) : null}

          {state.status === "done" && state.answer === "" ? (
            <Banner tone="info">
              No answer was generated. Try rephrasing the question.
            </Banner>
          ) : null}

          {state.status === "not_found" && notice ? (
            <NotFoundNotice
              message={notice.message}
              closest={state.closest}
              onOpenSource={onOpenSource}
              onSearchAll={
                state.scope
                  ? () => {
                      setSelectedScope(null);
                      void ask(state.question, null);
                    }
                  : undefined
              }
              searchAllDisabled={!online}
            />
          ) : notice ? (
            <Banner
              tone={notice.tone ?? "danger"}
              action={
                notice.action === "new-session" ? (
                  // Re-runs the server page, which re-checks the dead session
                  // and shows the landing page (with Try demo).
                  <Button size="sm" onClick={() => router.refresh()}>
                    Start a new demo
                  </Button>
                ) : notice.retryable ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void ask(state.question, state.scope)}
                  >
                    Retry
                  </Button>
                ) : null
              }
            >
              {notice.message}
            </Banner>
          ) : null}

          {sourcesPending ? <SourcesSkeleton /> : null}
          {state.sources && state.status !== "not_found" ? (
            <div className="flex animate-fade-in flex-col gap-4">
              <SourceList
                sources={cited}
                activeMarker={activeMarker}
                openChunkId={openChunkId}
                onHighlight={setActiveMarker}
                onOpenSource={onOpenSource}
              />
              {others.length > 0 ? (
                <details>
                  <summary className="w-fit cursor-pointer rounded-sm text-sm font-medium text-ink pointer-coarse:py-2">
                    Other passages searched ({others.length})
                  </summary>
                  <div className="mt-3">
                    <SourceList
                      sources={others}
                      label="Other passages"
                      showHeading={false}
                      openChunkId={openChunkId}
                      onOpenSource={onOpenSource}
                    />
                  </div>
                </details>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}

/** Three lines at answer line height (32px each), the last 60% wide (DESIGN 5.9). */
function AnswerSkeleton() {
  return (
    <div className="flex max-w-[36rem] flex-col" aria-hidden="true">
      {["w-full", "w-full", "w-3/5"].map((width, index) => (
        <div key={index} className="flex h-8 items-center">
          <Skeleton className={`h-4 ${width}`} />
        </div>
      ))}
    </div>
  );
}

/** Two source-card shapes: title, two snippet lines, the button (DESIGN 5.9). */
function SourcesSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      {[0, 1].map((key) => (
        <div
          key={key}
          className="flex flex-col gap-2 rounded-lg border border-line bg-surface px-4 pt-4 pb-3"
        >
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="mt-1 h-5 w-24" />
        </div>
      ))}
    </div>
  );
}
