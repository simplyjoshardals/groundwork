"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { CaretDownIcon } from "@/components/ui/icons";
import { MAX_QUESTION_LENGTH } from "@/lib/ask/limits";
import {
  ALL_DOCUMENTS_VALUE,
  scopeFromSelectValue,
  scopeRowState,
  type ScopeOption,
} from "@/lib/documents/scope";

const MAX_LINES = 4;
/** The counter appears once the text passes this share of the limit. */
const COUNTER_FROM = 0.8;

/**
 * The ask box (DESIGN 5.2): a serif auto-growing textarea (1 to 4 lines) with
 * the submit button inside, bottom right. Enter submits, Shift+Enter adds a
 * line; Enter while an input method is composing (IME) is left alone. The
 * focus ring is on the container, because the textarea is not the visual
 * edge of the control. The helper row under it is always there (it holds the
 * counter or the offline note), so its text never moves the page.
 *
 * With two or more ready documents a native "Search in" select sits above the
 * box (Task 6.2): "All documents" or one document. It is native on purpose
 * (DESIGN 5.2): ten long titles, the platform's own picker on phones, and
 * keyboard and screen-reader behaviour for free; only the caret is ours. It is
 * locked while a question is running. Its row is reserved (invisible, inert)
 * as soon as two documents are in play, so it does not push the page down when
 * the second one turns ready.
 */
export function Composer({
  onSubmit,
  busy,
  offline,
  scope,
}: {
  onSubmit: (question: string) => void;
  busy: boolean;
  offline: boolean;
  scope?: {
    options: readonly ScopeOption[];
    /** Documents that are ready or on their way (not failed). */
    candidates: number;
    /** The selected document id, or null for all documents. */
    value: string | null;
    onChange: (documentId: string | null) => void;
  };
}) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const helperId = useId();
  const scopeId = useId();
  const rowState = scope
    ? scopeRowState(scope.options, scope.candidates)
    : "none";
  const trimmed = value.trim();
  const canSubmit = !busy && !offline && trimmed.length > 0;
  const showCounter = value.length > MAX_QUESTION_LENGTH * COUNTER_FROM;

  // Grow with the text up to MAX_LINES, then scroll inside.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    const style = getComputedStyle(el);
    const lineHeight = Number.parseFloat(style.lineHeight);
    const padding =
      Number.parseFloat(style.paddingTop) +
      Number.parseFloat(style.paddingBottom);
    const max = Number.isFinite(lineHeight)
      ? lineHeight * MAX_LINES + padding
      : Infinity;
    el.style.height = `${Math.min(el.scrollHeight, max)}px`;
  }, [value]);

  function submit() {
    if (!canSubmit) return;
    onSubmit(trimmed);
    setValue("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) return;
    if (event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  }

  function onFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit();
  }

  return (
    <form onSubmit={onFormSubmit} className="flex flex-col gap-1.5">
      {scope && rowState !== "none" ? (
        <div
          className={cn(
            "flex items-center gap-2 pb-0.5",
            rowState === "reserved" && "invisible",
          )}
          aria-hidden={rowState === "reserved" ? true : undefined}
        >
          <label
            htmlFor={scopeId}
            className="shrink-0 text-xs font-medium text-muted"
          >
            Search in
          </label>
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <select
              id={scopeId}
              value={scope.value ?? ALL_DOCUMENTS_VALUE}
              disabled={busy || rowState === "reserved"}
              onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                scope.onChange(
                  scopeFromSelectValue(event.target.value, scope.options),
                )
              }
              className="h-9 w-full appearance-none truncate rounded-lg border border-control bg-surface pr-9 pl-3 text-base text-ink pointer-fine:text-sm pointer-coarse:h-11 disabled:cursor-not-allowed disabled:border-line disabled:bg-sunken disabled:text-muted"
            >
              <option value={ALL_DOCUMENTS_VALUE}>All documents</option>
              {scope.options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.title}
                </option>
              ))}
            </select>
            <CaretDownIcon className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted" />
          </div>
        </div>
      ) : null}
      <label htmlFor="ask-question" className="sr-only">
        Ask a question about your documents
      </label>
      <div className="flex items-end gap-2 rounded-lg border border-control bg-surface p-2 transition-colors duration-(--dur-fast) focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/40">
        <textarea
          id="ask-question"
          ref={ref}
          rows={1}
          value={value}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
            setValue(event.target.value)
          }
          onKeyDown={onKeyDown}
          maxLength={MAX_QUESTION_LENGTH}
          autoComplete="off"
          placeholder="Ask a question…"
          aria-describedby={helperId}
          className="min-h-10 min-w-0 flex-1 pointer-coarse:min-h-11 resize-none bg-transparent px-2 py-1 font-serif text-read text-ink outline-none placeholder:text-muted"
        />
        <Button
          type="submit"
          disabled={!canSubmit}
          className="min-w-24 shrink-0"
        >
          {busy ? "Asking…" : "Ask"}
        </Button>
      </div>
      <p
        id={helperId}
        className="flex min-h-4 justify-between gap-3 text-xs text-muted"
      >
        <span>{offline ? "You’re offline. Asking is paused." : null}</span>
        <span
          className={cn("font-mono tabular-nums", !showCounter && "invisible")}
        >
          {value.length}/{MAX_QUESTION_LENGTH}
        </span>
      </p>
    </form>
  );
}
