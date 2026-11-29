"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  countScopeCandidates,
  sameScopeOptions,
  toScopeOptions,
  type ScopeOption,
  type ScopeSource,
} from "@/lib/documents/scope";

interface DocumentScopeValue {
  /** The documents a question can be scoped to (ready ones), in shelf order. */
  options: readonly ScopeOption[];
  /** Documents that are ready or on their way (not failed); see `scopeRowState`. */
  candidates: number;
  /**
   * The shelf calls this with the documents it last read. `null` (a read that
   * has not finished) changes nothing, and so does a read that changed nothing
   * the control shows, so a poll never re-renders the composer.
   */
  publishDocuments: (documents: readonly ScopeSource[] | null) => void;
}

const DocumentScopeContext = createContext<DocumentScopeValue | null>(null);

/** Without a provider (the dev drills) there is nothing to scope to. */
const NO_SCOPE: DocumentScopeValue = {
  options: [],
  candidates: 0,
  publishDocuments: () => undefined,
};

interface ScopeState {
  options: readonly ScopeOption[];
  candidates: number;
}

function toState(documents: readonly ScopeSource[]): ScopeState {
  return {
    options: toScopeOptions(documents),
    candidates: countScopeCandidates(documents),
  };
}

/**
 * Holds the options for the composer's "Search in" control (Task 6.2). The
 * documents live in the shelf's own state, in a sibling of the ask panel, so
 * this sits above both, like `UsageProvider`: it starts from the server's first
 * read (so the control is there on first paint) and the shelf keeps it fresh.
 */
export function DocumentScopeProvider({
  initial,
  children,
}: {
  initial: readonly ScopeSource[];
  children: ReactNode;
}) {
  const [{ options, candidates }, setState] = useState<ScopeState>(() =>
    toState(initial),
  );
  const publishDocuments = useCallback(
    (documents: readonly ScopeSource[] | null) => {
      if (documents === null) return;
      const next = toState(documents);
      setState((current) =>
        current.candidates === next.candidates &&
        sameScopeOptions(current.options, next.options)
          ? current
          : next,
      );
    },
    [],
  );
  const value = useMemo<DocumentScopeValue>(
    () => ({ options, candidates, publishDocuments }),
    [options, candidates, publishDocuments],
  );
  return <DocumentScopeContext value={value}>{children}</DocumentScopeContext>;
}

export function useDocumentScope(): DocumentScopeValue {
  return useContext(DocumentScopeContext) ?? NO_SCOPE;
}
