import type {
  SpreadDesignAnswer,
  SpreadDesigner,
} from "@/application/ports/spreadDesigner";
import {
  spreadDesignsSuccessSchema,
  spreadDesignsUnavailableSchema,
} from "@/application/spread-design/spreadDesignsApi";
import type { Fetch } from "@/infrastructure/reading/httpReadingProvider";

export interface HttpSpreadDesignOptions {
  /** The design endpoint, for example /tarot/api/v1/spread-designs. */
  readonly endpoint: string;
  /** Gives up after this long. */
  readonly timeoutMs: number;
  readonly fetch?: Fetch;
}

const UNAVAILABLE: SpreadDesignAnswer = Object.freeze({
  ok: false,
  reason: "unavailable",
});

async function bodyOf(response: Pick<Response, "json">): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

/**
 * Asks the site's spread-design endpoint. Every failure is an answer with
 * the server's reason; only the caller's own cancel rejects.
 */
export class HttpSpreadDesigner implements SpreadDesigner {
  readonly #options: HttpSpreadDesignOptions;

  constructor(options: HttpSpreadDesignOptions) {
    this.#options = options;
  }

  async design(
    situation: string,
    signal?: AbortSignal,
  ): Promise<SpreadDesignAnswer> {
    const { endpoint, timeoutMs } = this.#options;
    const send = this.#options.fetch ?? fetch;
    const timeout = AbortSignal.timeout(timeoutMs);
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;

    let response: Pick<Response, "status" | "json">;
    try {
      response = await send(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ situation }),
        signal: combined,
      });
    } catch (error) {
      // The caller's own cancel; a timeout or a lost connection is an answer.
      if (signal?.aborted) throw error;
      return UNAVAILABLE;
    }

    const body = await bodyOf(response);
    signal?.throwIfAborted();
    const success = spreadDesignsSuccessSchema.safeParse(body);
    if (response.status === 200 && success.success) {
      return { ok: true, design: success.data.design };
    }
    const refusal = spreadDesignsUnavailableSchema.safeParse(body);
    return refusal.success
      ? { ok: false, reason: refusal.data.reason }
      : UNAVAILABLE;
  }
}

/** Where AI designs are off (local builds): every design is unavailable. */
export class UnavailableSpreadDesigner implements SpreadDesigner {
  design(): Promise<SpreadDesignAnswer> {
    return Promise.resolve(UNAVAILABLE);
  }
}
