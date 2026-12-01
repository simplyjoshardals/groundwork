import { describe, expect, it } from "vitest";
import { describeError } from "@/lib/ask/errors";
import {
  MAX_LOGGED_MESSAGE_LENGTH,
  REDACTED,
  redactSecrets,
  toLogMessage,
} from "@/lib/logging/redact";

// Key-shaped strings are built at run time so the repository holds no literal
// that looks like a real credential.
const googleKey = ["AI", "za", "q".repeat(35)].join("");
const groqKey = ["gs", "k_", "a1b2c3d4e5".repeat(3)].join("");
const supabaseSecret = ["sb_", "secret_", "Z9y8X7w6V5u4"].join("");
const supabasePublishable = ["sb_", "publishable_", "Abc123Def456"].join("");
const jwt = [
  "eyJ",
  "hbGciOiJIUzI1NiJ9",
  ".eyJ",
  "yb2xlIjoic2VydmljZSJ9",
  ".sig_-0",
].join("");

describe("redactSecrets", () => {
  it.each([
    ["a Google API key", googleKey],
    ["a Groq key", groqKey],
    ["a Supabase secret key", supabaseSecret],
    ["a Supabase publishable key", supabasePublishable],
    ["a JWT", jwt],
  ])("replaces %s", (_label, secret) => {
    const out = redactSecrets(`call failed for ${secret} at once`);
    expect(out).toBe(`call failed for ${REDACTED} at once`);
    expect(out).not.toContain(secret);
  });

  it("replaces a bearer token, case-insensitively", () => {
    expect(redactSecrets("Authorization: bearer abc123.def456-ghi789")).toBe(
      `Authorization: ${REDACTED}`,
    );
  });

  it("replaces every occurrence, not just the first", () => {
    expect(redactSecrets(`${googleKey} and ${googleKey}`)).toBe(
      `${REDACTED} and ${REDACTED}`,
    );
  });

  it("leaves ordinary text alone", () => {
    const text =
      "TypeError: Cannot read properties of undefined (reading 'id')";
    expect(redactSecrets(text)).toBe(text);
  });
});

describe("toLogMessage", () => {
  it("keeps the first line only, so a stack or a body stays out", () => {
    expect(
      toLogMessage("Error: boom\n    at run (file.ts:1:1)\n    at next"),
    ).toBe("Error: boom");
  });

  it("caps the length and marks the cut", () => {
    const out = toLogMessage("x".repeat(MAX_LOGGED_MESSAGE_LENGTH + 50));
    expect(out).toHaveLength(MAX_LOGGED_MESSAGE_LENGTH);
    expect(out.endsWith("…")).toBe(true);
  });

  it("redacts before it cuts, so a secret never survives at the boundary", () => {
    const out = toLogMessage(
      `${"y".repeat(MAX_LOGGED_MESSAGE_LENGTH - 10)}${googleKey}`,
    );
    expect(out).not.toContain("AIza");
  });
});

describe("describeError", () => {
  it("names the error and redacts a secret its message echoes", () => {
    const out = describeError(new TypeError(`fetch failed: ?key=${googleKey}`));
    expect(out).toBe(`TypeError: fetch failed: ?key=${REDACTED}`);
  });

  it("keeps only the first line of a multi-line message", () => {
    expect(describeError(new Error("first\nsecond\nthird"))).toBe(
      "Error: first",
    );
  });

  it("does not print a thrown non-Error value", () => {
    expect(describeError(`oops ${googleKey}`)).toBe(
      "A non-Error value was thrown",
    );
  });
});
