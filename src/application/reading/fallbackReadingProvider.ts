import {
  isAbortError,
  isUsedUpAllowance,
  ReadingUnavailableError,
  type InterpretOptions,
  type ReadingProvider,
} from "@/application/ports/readingProvider";
import type {
  ReadingFallbackReason,
  ReadingRequest,
  ReadingResult,
} from "@/domain/reading/types";

function reasonOf(error: unknown): ReadingFallbackReason {
  return error instanceof ReadingUnavailableError
    ? error.reason
    : "unavailable";
}

/**
 * Asks the primary provider first and, when it is unavailable, the
 * fallback. The result then records why the fallback answered. A used-up
 * allowance and the player's own cancel are passed on, never stood in for.
 */
export class FallbackReadingProvider implements ReadingProvider {
  readonly id: string;
  readonly source;
  readonly #primary: ReadingProvider;
  readonly #fallback: ReadingProvider;

  constructor(primary: ReadingProvider, fallback: ReadingProvider) {
    this.id = `${primary.id}+${fallback.id}`;
    this.source = primary.source;
    this.#primary = primary;
    this.#fallback = fallback;
  }

  async interpret(
    request: ReadingRequest,
    options: InterpretOptions = {},
  ): Promise<ReadingResult> {
    try {
      return await this.#primary.interpret(request, options);
    } catch (error) {
      if (isAbortError(error) || options.signal?.aborted) throw error;
      // A pre-written reading in place of a used-up allowance reads like an
      // answer that ignored the question; the player is told instead.
      if (isUsedUpAllowance(error)) throw error;
      const result = await this.#fallback.interpret(request, options);
      return { ...result, fallback: { reason: reasonOf(error) } };
    }
  }
}
