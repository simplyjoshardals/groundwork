import { toLogMessage } from "@/lib/logging/redact";

/**
 * One-line description of a thrown value for server logs: name and message
 * only, redacted and capped (`toLogMessage`). Provider errors never carry
 * bodies or keys by construction (lib/providers/errors.ts); the redaction is
 * the second layer for any other error whose message happens to echo a secret.
 */
export function describeError(error: unknown): string {
  return error instanceof Error
    ? toLogMessage(`${error.name}: ${error.message}`)
    : "A non-Error value was thrown";
}
