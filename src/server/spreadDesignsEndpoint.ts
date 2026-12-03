import {
  MAX_SPREAD_DESIGN_REQUEST_BYTES,
  SPREAD_DESIGNS_STATUS,
} from "@/application/spread-design/spreadDesignsApi";
import {
  serveSpreadDesign,
  type ServeSpreadDesignOutcome,
} from "@/application/use-cases/serveSpreadDesign";
import { WorkersAiTextGenerator } from "@/infrastructure/reading/ai/workersAiTextGenerator";
import { AiSpreadDesigner } from "@/infrastructure/spread-design/aiSpreadDesigner";
import {
  countedVisitor,
  failureResponse,
  handleAiPost,
  json,
  type EndpointLog,
} from "@/server/endpointSupport";
import type { ReadingEndpointConfig } from "@/server/readingEndpointConfig";

export interface SpreadDesignsEndpointDeps {
  readonly now: () => Date;
  /** Milliseconds from any fixed point, for timing model calls. */
  readonly clock: () => number;
  readonly log: EndpointLog;
}

function responseFor(outcome: ServeSpreadDesignOutcome): Response {
  return outcome.ok
    ? json(SPREAD_DESIGNS_STATUS.ok, { design: outcome.design })
    : failureResponse(outcome.failure, SPREAD_DESIGNS_STATUS[outcome.failure]);
}

async function serve(
  request: Request,
  body: unknown,
  config: ReadingEndpointConfig,
  deps: SpreadDesignsEndpointDeps,
): Promise<ServeSpreadDesignOutcome> {
  const { visitor, limiter } = await countedVisitor(
    request,
    config,
    {
      daily: config.dailySpreadDesigns,
      perVisitor: config.visitorDailySpreadDesigns,
      scope: "spreadDesign",
    },
    deps.now(),
  );
  const designer = new AiSpreadDesigner(
    new WorkersAiTextGenerator(
      config.ai,
      {
        model: config.model,
        maxOutputTokens: config.spreadDesignMaxOutputTokens,
        timeoutMs: config.spreadDesignTimeoutMs,
      },
      {
        log: (record) =>
          deps.log({ event: "spread-design.ai-call", ...record }),
        now: deps.clock,
      },
    ),
    {
      log: (record) =>
        deps.log({ event: "spread-design.rejected-attempt", ...record }),
    },
  );
  return serveSpreadDesign(body, visitor, { limiter, designer });
}

/**
 * POST /<slug>/api/v1/spread-designs: one spread designed for the reader's
 * situation (`{ situation }`). Answers 429 or 503 with a reason when no
 * design can be made, so the browser can say why.
 */
export function handleSpreadDesignsRequest(
  request: Request,
  env: unknown,
  deps: SpreadDesignsEndpointDeps,
): Promise<Response> {
  return handleAiPost(request, env, deps.log, {
    event: "spread-design",
    maxBytes: MAX_SPREAD_DESIGN_REQUEST_BYTES,
    serve: (body, config) => serve(request, body, config, deps),
    respond: responseFor,
  });
}
