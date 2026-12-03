import {
  MAX_READING_REQUEST_BYTES,
  READINGS_STATUS,
} from "@/application/reading/readingsApi";
import {
  serveReading,
  type ServeReadingOutcome,
} from "@/application/use-cases/serveReading";
import type { DeckRegistry } from "@/domain/deck/deckRegistry";
import { AiReadingProvider } from "@/infrastructure/reading/ai/aiReadingProvider";
import { WorkersAiTextGenerator } from "@/infrastructure/reading/ai/workersAiTextGenerator";
import { BUNDLED_READING_SOURCES } from "@/infrastructure/reading/prewrittenReadingProvider";
import {
  countedVisitor,
  failureResponse,
  handleAiPost,
  json,
  type EndpointLog,
} from "@/server/endpointSupport";
import type { ReadingEndpointConfig } from "@/server/readingEndpointConfig";

export type { EndpointLog } from "@/server/endpointSupport";

export interface ReadingsEndpointDeps {
  readonly registry: DeckRegistry;
  readonly now: () => Date;
  /** Milliseconds from any fixed point, for timing model calls. */
  readonly clock: () => number;
  readonly log: EndpointLog;
}

function responseFor(outcome: ServeReadingOutcome): Response {
  return outcome.ok
    ? json(READINGS_STATUS.ok, { result: outcome.result })
    : failureResponse(outcome.failure, READINGS_STATUS[outcome.failure]);
}

async function serve(
  request: Request,
  body: unknown,
  config: ReadingEndpointConfig,
  deps: ReadingsEndpointDeps,
): Promise<ServeReadingOutcome> {
  const { visitor, limiter } = await countedVisitor(
    request,
    config,
    {
      daily: config.dailyReadings,
      perVisitor: config.visitorDailyReadings,
      scope: "reading",
    },
    deps.now(),
  );
  const provider = new AiReadingProvider(
    deps.registry,
    new WorkersAiTextGenerator(
      config.ai,
      {
        model: config.model,
        maxOutputTokens: config.maxOutputTokens,
        timeoutMs: config.aiTimeoutMs,
      },
      {
        log: (record) => deps.log({ event: "reading.ai-call", ...record }),
        now: deps.clock,
      },
    ),
    BUNDLED_READING_SOURCES,
  );
  return serveReading(body, visitor, {
    registry: deps.registry,
    limiter,
    provider,
  });
}

/**
 * POST /<slug>/api/v1/readings: one AI reading for a `ReadingRequest`.
 * Answers 429 or 503 with a reason when the browser should fall back to
 * pre-written content instead.
 */
export function handleReadingsRequest(
  request: Request,
  env: unknown,
  deps: ReadingsEndpointDeps,
): Promise<Response> {
  return handleAiPost(request, env, deps.log, {
    event: "reading",
    maxBytes: MAX_READING_REQUEST_BYTES,
    serve: (body, config) => serve(request, body, config, deps),
    respond: responseFor,
  });
}
