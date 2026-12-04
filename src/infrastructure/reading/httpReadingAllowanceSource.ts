import type { ReadingAllowanceSource } from "@/application/ports/readingAllowanceSource";
import { readingAllowanceResponseSchema } from "@/application/reading/readingsApi";
import type { ReadingAllowance } from "@/domain/reading/readingAllowance";
import type { Fetch } from "@/infrastructure/reading/httpReadingProvider";

export interface HttpReadingAllowanceOptions {
  /** The allowance endpoint, for example /tarot/api/v1/reading-allowance. */
  readonly endpoint: string;
  readonly fetch?: Fetch;
}

/**
 * Reads the visitor's allowance from the site's endpoint. A count that
 * cannot be read is shown as no count at all, never as a guess.
 */
export class HttpReadingAllowanceSource implements ReadingAllowanceSource {
  readonly #options: HttpReadingAllowanceOptions;

  constructor(options: HttpReadingAllowanceOptions) {
    this.#options = options;
  }

  async current(signal?: AbortSignal): Promise<ReadingAllowance | undefined> {
    const send = this.#options.fetch ?? fetch;
    try {
      const response = await send(this.#options.endpoint, {
        method: "GET",
        cache: "no-store",
        signal,
      });
      if (response.status !== 200) return undefined;
      const parsed = readingAllowanceResponseSchema.safeParse(
        await response.json(),
      );
      return parsed.success ? parsed.data.allowance : undefined;
    } catch {
      return undefined;
    }
  }
}
