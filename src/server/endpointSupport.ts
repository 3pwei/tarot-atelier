import { AI_ENDPOINT_STATUS } from "@/application/reading/readingsApi";
import { usageDayOf } from "@/application/use-cases/serveReading";
import {
  D1UsageLimiter,
  migrateUsageStore,
  type D1Database,
  type UsageLimits,
} from "@/infrastructure/reading/usage/d1UsageLimiter";
import {
  readingEndpointConfigOf,
  type ReadingEndpointConfig,
} from "@/server/readingEndpointConfig";

/**
 * What the site's AI endpoints (readings, spread designs) share: how a POST
 * is read and checked, how visitors are counted, and how answers are sent.
 */

/** A structured log line. It never carries questions, situations or answers. */
export type EndpointLog = (event: Readonly<Record<string, unknown>>) => void;

export function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

/** Browsers send Origin on cross-site posts; only this site may spend quota. */
function isForeignOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && origin !== new URL(request.url).origin;
}

async function readBody(
  request: Request,
  maxBytes: number,
): Promise<string | undefined> {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > maxBytes) return undefined;
  const text = await request.text();
  return new TextEncoder().encode(text).length > maxBytes ? undefined : text;
}

function parseJson(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

/**
 * One anonymous key per visitor per day: a salted hash of the address, so
 * the address itself is never stored and keys cannot be linked across days.
 */
async function visitorKeyOf(
  request: Request,
  salt: string,
  day: string,
): Promise<string> {
  const address = request.headers.get("cf-connecting-ip") ?? "unknown";
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${salt}|${day}|${address}`),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

/** Migrates each usage store once per running instance. */
const migrations = new WeakMap<D1Database, Promise<void>>();

function migrateOnce(
  db: D1Database,
  limiter: D1UsageLimiter,
  day: string,
): Promise<void> {
  let migration = migrations.get(db);
  if (!migration) {
    migration = migrateUsageStore(db).then(() => limiter.forgetBefore(day));
    migrations.set(db, migration);
    migration.catch(() => migrations.delete(db));
  }
  return migration;
}

/** Who is asking, and a limiter that counts them, for one request. */
export interface CountedVisitor {
  readonly visitor: { readonly key: string; readonly day: string };
  readonly limiter: D1UsageLimiter;
}

/** The visitor's key and a ready usage store for `limits`, today. */
export async function countedVisitor(
  request: Request,
  config: ReadingEndpointConfig,
  limits: UsageLimits,
  now: Date,
): Promise<CountedVisitor> {
  const day = usageDayOf(now);
  const limiter = new D1UsageLimiter(config.usageDb, limits);
  await migrateOnce(config.usageDb, limiter, day);
  return {
    visitor: { key: await visitorKeyOf(request, config.visitorSalt, day), day },
    limiter,
  };
}

/** An outcome an AI endpoint can log without quoting anyone. */
export interface LoggableOutcome {
  readonly ok: boolean;
  readonly failure?: string;
  readonly detail?: string;
}

export interface AiPost<Outcome extends LoggableOutcome> {
  /** Names the endpoint's log events, e.g. "reading". */
  readonly event: string;
  readonly maxBytes: number;
  readonly serve: (
    body: unknown,
    config: ReadingEndpointConfig,
  ) => Promise<Outcome>;
  readonly respond: (outcome: Outcome) => Response;
}

/**
 * Handles one POST to an AI endpoint: refuses other sites, oversized or
 * malformed bodies and a misconfigured project, then serves and logs.
 */
export async function handleAiPost<Outcome extends LoggableOutcome>(
  request: Request,
  env: unknown,
  log: EndpointLog,
  endpoint: AiPost<Outcome>,
): Promise<Response> {
  if (isForeignOrigin(request)) {
    return json(AI_ENDPOINT_STATUS["forbidden-origin"], {
      error: "forbidden-origin",
    });
  }
  const text = await readBody(request, endpoint.maxBytes);
  if (text === undefined) {
    return json(AI_ENDPOINT_STATUS["too-large"], { error: "too-large" });
  }
  const body = parseJson(text);
  if (!body.ok) {
    return json(AI_ENDPOINT_STATUS["invalid-request"], {
      error: "invalid-request",
    });
  }

  const config = readingEndpointConfigOf(env);
  if (!config.ok) {
    log({
      event: `${endpoint.event}.misconfigured`,
      problems: config.problems,
    });
    return json(AI_ENDPOINT_STATUS.unavailable, { reason: "unavailable" });
  }

  try {
    const outcome = await endpoint.serve(body.value, config.config);
    log({
      event: `${endpoint.event}.served`,
      outcome: outcome.ok ? "ok" : outcome.failure,
      ...(!outcome.ok && outcome.detail ? { detail: outcome.detail } : {}),
    });
    return endpoint.respond(outcome);
  } catch (error) {
    log({
      event: `${endpoint.event}.failed`,
      error: error instanceof Error ? error.name : "unknown",
    });
    return json(AI_ENDPOINT_STATUS.unavailable, { reason: "unavailable" });
  }
}

/** A failure as JSON: request errors under `error`, the rest under `reason`. */
export function failureResponse(failure: string, status: number): Response {
  return failure === "invalid-request"
    ? json(status, { error: failure })
    : json(status, { reason: failure });
}
