import { isAbortError } from "@/application/ports/readingProvider";
import type {
  SpreadDesignAnswer,
  SpreadDesigner,
} from "@/application/ports/spreadDesigner";
import type { UsageLimiter } from "@/application/ports/usageLimiter";
import {
  spreadDesignRequestSchema,
  type ServeSpreadDesignFailure,
} from "@/application/spread-design/spreadDesignsApi";
import type { ReadingVisitor } from "@/application/use-cases/serveReading";
import { findCertaintyPhrases } from "@/domain/reading/readingSafety";
import {
  checkSituation,
  spreadDesignIssues,
  type SpreadDesign,
} from "@/domain/spread/design/spreadDesign";

export type ServeSpreadDesignOutcome =
  | { readonly ok: true; readonly design: SpreadDesign }
  | {
      readonly ok: false;
      readonly failure: ServeSpreadDesignFailure;
      /** Why, for the server log only; it never quotes reader or model text. */
      readonly detail?: string;
    };

export interface ServeSpreadDesignDeps {
  /** Counts designs, apart from readings. */
  readonly limiter: UsageLimiter;
  /** The AI designer; its design is checked before it reaches a reader. */
  readonly designer: SpreadDesigner;
}

function designTexts(design: SpreadDesign): readonly string[] {
  return [
    design.mainQuestion,
    design.rationale,
    ...design.positions.flatMap((position) => [
      position.name,
      position.question,
      position.reason,
    ]),
  ];
}

/**
 * Why a design cannot be shown, or `undefined` when it is whole and safe.
 * Certainty phrases are named because they come from our own fixed list.
 */
function unservableBecause(design: SpreadDesign): string | undefined {
  const issues = spreadDesignIssues(design);
  if (issues.length > 0) {
    return `design-rules (${issues.map((issue) => issue.code).join(", ")})`;
  }
  const phrases = designTexts(design).flatMap(findCertaintyPhrases);
  return phrases.length > 0
    ? `certainty-phrases (${phrases.join(", ")})`
    : undefined;
}

/**
 * Serves one spread design on the server: validates the situation, counts
 * it against the visitor's and the site's daily design limits, asks the
 * designer and refuses any design that breaks the rules or states certainty.
 */
export async function serveSpreadDesign(
  body: unknown,
  visitor: ReadingVisitor,
  deps: ServeSpreadDesignDeps,
  signal?: AbortSignal,
): Promise<ServeSpreadDesignOutcome> {
  const parsed = spreadDesignRequestSchema.safeParse(body);
  const situation = parsed.success
    ? checkSituation(parsed.data.situation)
    : undefined;
  if (!situation?.ok) return { ok: false, failure: "invalid-request" };

  const claim = await deps.limiter.claim(visitor.key, visitor.day);
  if (claim !== "granted") return { ok: false, failure: claim };

  let answer: SpreadDesignAnswer;
  try {
    answer = await deps.designer.design(situation.situation, signal);
  } catch (error) {
    if (isAbortError(error)) throw error;
    return { ok: false, failure: "unavailable", detail: "designer-error" };
  }
  if (!answer.ok) return { ok: false, failure: answer.reason };

  const problem = unservableBecause(answer.design);
  return problem === undefined
    ? { ok: true, design: answer.design }
    : { ok: false, failure: "unavailable", detail: problem };
}
