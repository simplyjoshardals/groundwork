import type { OwnDocument } from "./list-own-documents";

/**
 * Which document a question is scoped to (Task 6.2). Pure, no `server-only`:
 * the composer and the ask panel use it in the browser.
 *
 * Scoping only makes sense for documents the search can reach, so the options
 * are the `ready` ones (`match_chunks` ignores every other status). The server
 * still decides what a scoped question may match: RLS and the `ready` filter
 * apply whatever id is sent, so a stale or foreign id just finds nothing.
 */

export interface ScopeOption {
  id: string;
  title: string;
}

/** What the options are built from: a subset of `OwnDocument`. */
export type ScopeSource = Pick<OwnDocument, "id" | "title" | "status">;

/** Below this many choices, scoping changes nothing, so the control is hidden. */
export const MIN_SCOPE_OPTIONS = 2;

/**
 * How many documents could still become choices: everything except `failed`,
 * which never becomes ready. The composer reserves the control's row while
 * this reaches the minimum but fewer than that many are ready, so the control
 * appears in place (see `scopeRowState`).
 */
export function countScopeCandidates(
  documents: readonly ScopeSource[],
): number {
  return documents.filter((doc) => doc.status !== "failed").length;
}

export type ScopeRowState =
  /** The control is drawn and usable. */
  | "shown"
  /** Not usable yet, but it will be: the row keeps its height, invisible and inert. */
  | "reserved"
  /** Nothing to scope to: no row. */
  | "none";

/**
 * The row is reserved from the moment the user has two documents in play, not
 * from the moment the second one turns ready, so the page does not move while
 * the user is looking at the answer. The one remaining shift is when the second
 * document is added, which the user just did.
 */
export function scopeRowState(
  options: readonly ScopeOption[],
  candidates: number,
): ScopeRowState {
  if (canScope(options)) return "shown";
  return candidates >= MIN_SCOPE_OPTIONS ? "reserved" : "none";
}

/** The `<select>` value for "no scope". Never a valid document id. */
export const ALL_DOCUMENTS_VALUE = "";

/** The ready documents, in the order given. */
export function toScopeOptions(
  documents: readonly ScopeSource[],
): ScopeOption[] {
  return documents
    .filter((doc) => doc.status === "ready")
    .map((doc) => ({ id: doc.id, title: doc.title }));
}

export function canScope(options: readonly ScopeOption[]): boolean {
  return options.length >= MIN_SCOPE_OPTIONS;
}

/** Same ids and titles in the same order (so a poll that changed nothing is a no-op). */
export function sameScopeOptions(
  a: readonly ScopeOption[],
  b: readonly ScopeOption[],
): boolean {
  return (
    a.length === b.length &&
    a.every((option, i) => {
      const other = b[i];
      return (
        other !== undefined &&
        option.id === other.id &&
        option.title === other.title
      );
    })
  );
}

/**
 * The selected option, if it is still one of the options, else `null` (all
 * documents). A document that was deleted or stopped being ready therefore
 * drops out of the scope by itself.
 */
export function findScopeOption(
  selected: string | null,
  options: readonly ScopeOption[],
): ScopeOption | null {
  if (selected === null) return null;
  return options.find((option) => option.id === selected) ?? null;
}

/** The id to send for `findScopeOption`, or `null` for all documents. */
export function resolveScope(
  selected: string | null,
  options: readonly ScopeOption[],
): string | null {
  return findScopeOption(selected, options)?.id ?? null;
}

/**
 * Reads a `<select>` value back as a scope. The DOM value is untrusted (it can
 * be edited in DevTools), so it only counts if it is one of the options.
 */
export function scopeFromSelectValue(
  value: string,
  options: readonly ScopeOption[],
): string | null {
  return value === ALL_DOCUMENTS_VALUE ? null : resolveScope(value, options);
}
