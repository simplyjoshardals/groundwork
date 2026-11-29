import { SourceList } from "@/components/source-list";
import { Button } from "@/components/ui/button";
import type { StreamSource } from "@/types/ask-stream";

/**
 * The refusal (DESIGN 6.4 P-b). Not finding an answer is a normal outcome, not
 * a failure, so this is a neutral card: no red, no Retry, `role="status"`.
 * Errors and warnings are banners in `ask-panel.tsx`. The closest passages sit
 * in a collapsed `<details>` so they are there to read without implying that
 * they answer the question.
 */
export function NotFoundNotice({
  message,
  closest,
  onOpenSource,
  onSearchAll,
  searchAllDisabled = false,
}: {
  message: string;
  closest: readonly StreamSource[];
  onOpenSource: (source: StreamSource, trigger: HTMLElement) => void;
  /**
   * Set when the question was scoped to one document (Task 6.2): the card
   * offers to ask the same question again across all documents.
   */
  onSearchAll?: () => void;
  searchAllDisabled?: boolean;
}) {
  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-lg border border-line bg-sunken p-4"
    >
      <p className="font-serif text-read text-ink">{message}</p>
      <p className="text-sm text-muted">
        {onSearchAll
          ? "Try rephrasing, or widen the search."
          : "Try rephrasing, or ask about something the documents cover."}
      </p>
      {onSearchAll ? (
        <Button
          variant="secondary"
          size="sm"
          className="w-fit"
          disabled={searchAllDisabled}
          onClick={onSearchAll}
        >
          Search all documents
        </Button>
      ) : null}
      {closest.length > 0 ? (
        <details className="group">
          <summary className="w-fit cursor-pointer rounded-sm text-sm font-medium text-ink pointer-coarse:py-2">
            Closest passages ({closest.length})
          </summary>
          <div className="mt-3">
            <SourceList
              sources={closest}
              label="Closest passages"
              showHeading={false}
              onOpenSource={onOpenSource}
            />
          </div>
        </details>
      ) : null}
    </div>
  );
}
