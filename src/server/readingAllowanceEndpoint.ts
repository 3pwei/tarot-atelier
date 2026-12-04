import { AI_ENDPOINT_STATUS } from "@/application/reading/readingsApi";
import {
  countedVisitor,
  json,
  type EndpointLog,
} from "@/server/endpointSupport";
import { readingEndpointConfigOf } from "@/server/readingEndpointConfig";

export interface ReadingAllowanceEndpointDeps {
  readonly now: () => Date;
  readonly log: EndpointLog;
}

/**
 * GET /<slug>/api/v1/reading-allowance: how many free AI readings this
 * visitor has left today. Reading it never counts a use.
 */
export async function handleReadingAllowanceRequest(
  request: Request,
  env: unknown,
  deps: ReadingAllowanceEndpointDeps,
): Promise<Response> {
  const config = readingEndpointConfigOf(env);
  if (!config.ok) {
    deps.log({
      event: "reading-allowance.misconfigured",
      problems: config.problems,
    });
    return json(AI_ENDPOINT_STATUS.unavailable, { reason: "unavailable" });
  }
  try {
    const { visitor, limiter } = await countedVisitor(
      request,
      config.config,
      {
        daily: config.config.dailyReadings,
        perVisitor: config.config.visitorDailyReadings,
        scope: "reading",
      },
      deps.now(),
    );
    const allowance = await limiter.allowance(visitor.key, visitor.day);
    return json(AI_ENDPOINT_STATUS.ok, { allowance });
  } catch (error) {
    deps.log({
      event: "reading-allowance.failed",
      error: error instanceof Error ? error.name : "unknown",
    });
    return json(AI_ENDPOINT_STATUS.unavailable, { reason: "unavailable" });
  }
}
