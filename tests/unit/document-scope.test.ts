import { describe, expect, it } from "vitest";
import {
  ALL_DOCUMENTS_VALUE,
  canScope,
  countScopeCandidates,
  findScopeOption,
  resolveScope,
  scopeRowState,
  sameScopeOptions,
  scopeFromSelectValue,
  toScopeOptions,
  type ScopeSource,
} from "@/lib/documents/scope";

const doc = (
  id: string,
  title: string,
  status: ScopeSource["status"] = "ready",
): ScopeSource => ({ id, title, status });

const A = doc("a", "Handbook");
const B = doc("b", "FAQ");

describe("toScopeOptions", () => {
  it("keeps only ready documents, in order, as id and title", () => {
    const options = toScopeOptions([
      A,
      doc("q", "Queued", "queued"),
      doc("p", "Processing", "processing"),
      doc("f", "Failed", "failed"),
      B,
    ]);
    expect(options).toEqual([
      { id: "a", title: "Handbook" },
      { id: "b", title: "FAQ" },
    ]);
  });

  it("returns an empty list when nothing is ready", () => {
    expect(toScopeOptions([doc("q", "Queued", "queued")])).toEqual([]);
    expect(toScopeOptions([])).toEqual([]);
  });
});

describe("canScope", () => {
  it("needs at least two choices", () => {
    expect(canScope([])).toBe(false);
    expect(canScope(toScopeOptions([A]))).toBe(false);
    expect(canScope(toScopeOptions([A, B]))).toBe(true);
  });
});

describe("resolveScope", () => {
  const options = toScopeOptions([A, B]);

  it("keeps a selection that is still an option", () => {
    expect(resolveScope("a", options)).toBe("a");
  });

  it("falls back to all documents when the selection is gone or was never set", () => {
    expect(resolveScope("deleted", options)).toBeNull();
    expect(resolveScope(null, options)).toBeNull();
    expect(resolveScope("a", [])).toBeNull();
  });

  it("drops a document that stopped being ready", () => {
    const after = toScopeOptions([doc("a", "Handbook", "processing"), B]);
    expect(resolveScope("a", after)).toBeNull();
  });
});

describe("scopeFromSelectValue", () => {
  const options = toScopeOptions([A, B]);

  it("maps the empty value to all documents", () => {
    expect(scopeFromSelectValue(ALL_DOCUMENTS_VALUE, options)).toBeNull();
  });

  it("accepts an option id and rejects anything else", () => {
    expect(scopeFromSelectValue("b", options)).toBe("b");
    expect(scopeFromSelectValue("not-an-option", options)).toBeNull();
  });
});

describe("sameScopeOptions", () => {
  it("compares ids, titles and order", () => {
    const base = toScopeOptions([A, B]);
    expect(sameScopeOptions(base, toScopeOptions([A, B]))).toBe(true);
    expect(sameScopeOptions(base, toScopeOptions([B, A]))).toBe(false);
    expect(sameScopeOptions(base, toScopeOptions([A]))).toBe(false);
    expect(
      sameScopeOptions(base, toScopeOptions([A, doc("b", "Renamed")])),
    ).toBe(false);
  });
});

describe("findScopeOption", () => {
  const options = toScopeOptions([A, B]);

  it("returns the option itself, with its title", () => {
    expect(findScopeOption("b", options)).toEqual({ id: "b", title: "FAQ" });
  });

  it("returns null for no selection or a selection that is gone", () => {
    expect(findScopeOption(null, options)).toBeNull();
    expect(findScopeOption("deleted", options)).toBeNull();
  });
});

describe("countScopeCandidates", () => {
  it("counts everything that is or can become ready, not failed documents", () => {
    expect(
      countScopeCandidates([
        A,
        doc("q", "Queued", "queued"),
        doc("p", "Processing", "processing"),
        doc("f", "Failed", "failed"),
      ]),
    ).toBe(3);
    expect(countScopeCandidates([])).toBe(0);
  });
});

describe("scopeRowState", () => {
  it("is shown with two ready documents", () => {
    expect(scopeRowState(toScopeOptions([A, B]), 2)).toBe("shown");
  });

  it("is reserved while a second document is on its way", () => {
    expect(scopeRowState(toScopeOptions([A]), 2)).toBe("reserved");
    expect(scopeRowState([], 2)).toBe("reserved");
  });

  it("is absent with fewer than two documents in play", () => {
    expect(scopeRowState(toScopeOptions([A]), 1)).toBe("none");
    expect(scopeRowState([], 0)).toBe("none");
  });
});
