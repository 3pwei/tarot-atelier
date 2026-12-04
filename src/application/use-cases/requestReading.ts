import {
  isAbortError,
  isUsedUpAllowance,
  type ReadingProvider,
} from "@/application/ports/readingProvider";
import { answersRequest } from "@/application/reading/answersRequest";
import {
  readingRequestIdSchema,
  readingRequestSchema,
  readingResultSchema,
} from "@/application/reading/readingSchemas";
import type { ReadingRequest, ReadingResult } from "@/domain/reading/types";

export type ReadingFailure =
  | "invalid-request-id"
  | "invalid-request"
  /** The same request ID was reused for a different request. */
  | "request-id-conflict"
  | "cancelled"
  /** Today's free AI readings are used up, the visitor's or the site's. */
  | "allowance-used-up"
  | "provider-failed"
  /** The provider answered with something that is not a valid reading. */
  | "invalid-result";

function failureOf(
  error: unknown,
  signal: AbortSignal | undefined,
): ReadingFailure {
  if (isAbortError(error) || signal?.aborted) return "cancelled";
  return isUsedUpAllowance(error) ? "allowance-used-up" : "provider-failed";
}

export type ReadingOutcome =
  | { readonly ok: true; readonly result: ReadingResult }
  | { readonly ok: false; readonly failure: ReadingFailure };

/** How many recent request IDs are remembered for safe retries. */
export const REMEMBERED_REQUESTS = 20;

interface RememberedRequest {
  readonly fingerprint: string;
  readonly outcome: Promise<ReadingOutcome>;
}

export interface ReadingRequester {
  request(
    requestId: string,
    request: unknown,
    signal?: AbortSignal,
  ): Promise<ReadingOutcome>;
}

/**
 * Validates a request, asks the provider and validates its answer. Retrying
 * with the same request ID returns the same reading instead of asking again;
 * a failed or cancelled attempt is forgotten so that a retry runs anew.
 */
export function createReadingRequester(
  provider: ReadingProvider,
): ReadingRequester {
  const remembered = new Map<string, RememberedRequest>();

  function remember(requestId: string, entry: RememberedRequest): void {
    remembered.set(requestId, entry);
    if (remembered.size <= REMEMBERED_REQUESTS) return;
    const [oldest] = remembered.keys();
    if (oldest !== undefined) remembered.delete(oldest);
  }

  async function interpret(
    request: ReadingRequest,
    signal: AbortSignal | undefined,
  ): Promise<ReadingOutcome> {
    if (signal?.aborted) return { ok: false, failure: "cancelled" };
    let answer: unknown;
    try {
      answer = await provider.interpret(request, { signal });
    } catch (error) {
      return { ok: false, failure: failureOf(error, signal) };
    }
    if (signal?.aborted) return { ok: false, failure: "cancelled" };

    const parsed = readingResultSchema.safeParse(answer);
    if (!parsed.success || !answersRequest(parsed.data, request)) {
      return { ok: false, failure: "invalid-result" };
    }
    return { ok: true, result: parsed.data };
  }

  return {
    async request(requestId, request, signal) {
      if (!readingRequestIdSchema.safeParse(requestId).success) {
        return { ok: false, failure: "invalid-request-id" };
      }
      const parsed = readingRequestSchema.safeParse(request);
      if (!parsed.success) return { ok: false, failure: "invalid-request" };

      const fingerprint = JSON.stringify(parsed.data);
      const previous = remembered.get(requestId);
      if (previous) {
        return previous.fingerprint === fingerprint
          ? previous.outcome
          : { ok: false, failure: "request-id-conflict" };
      }

      const outcome = interpret(parsed.data, signal);
      remember(requestId, { fingerprint, outcome });
      const settled = await outcome;
      if (!settled.ok) remembered.delete(requestId);
      return settled;
    },
  };
}
