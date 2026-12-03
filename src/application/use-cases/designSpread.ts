import { isAbortError } from "@/application/ports/readingProvider";
import type {
  SpreadDesigner,
  SpreadDesignUnavailableReason,
} from "@/application/ports/spreadDesigner";
import {
  checkSituation,
  layOutDesign,
  type SpreadDesign,
} from "@/domain/spread/design/spreadDesign";
import { createSpreadFromLayout } from "@/domain/spread/templates";
import type { Spread } from "@/domain/spread/types";

export type DesignSpreadFailure =
  | "empty-situation"
  | "situation-too-long"
  | SpreadDesignUnavailableReason
  /** The designer answered with a design that breaks the rules. */
  | "invalid-design"
  | "cancelled";

export type DesignSpreadOutcome =
  | {
      readonly ok: true;
      /** The design, for showing the reader why it looks as it does. */
      readonly design: SpreadDesign;
      /** A fresh, undrawn spread laid out from the design. */
      readonly spread: Spread;
    }
  | { readonly ok: false; readonly failure: DesignSpreadFailure };

export interface DesignSpreadDeps {
  readonly designer: SpreadDesigner;
  readonly createId: () => string;
}

/**
 * Designs a spread for `situationText` and lays it out, ready to shuffle.
 * Never throws: every way it can go wrong is a `failure`.
 */
export async function designSpread(
  situationText: string,
  deps: DesignSpreadDeps,
  signal?: AbortSignal,
): Promise<DesignSpreadOutcome> {
  const situation = checkSituation(situationText);
  if (!situation.ok) {
    return {
      ok: false,
      failure:
        situation.code === "empty" ? "empty-situation" : "situation-too-long",
    };
  }

  const answer = await deps.designer
    .design(situation.situation, signal)
    .catch((error: unknown) => ({
      ok: false as const,
      // An abort may surface as another error, depending on the runtime.
      reason:
        isAbortError(error) || signal?.aborted === true
          ? ("cancelled" as const)
          : ("unavailable" as const),
    }));
  if (!answer.ok) return { ok: false, failure: answer.reason };

  const laidOut = layOutDesign(answer.design);
  if (!laidOut.ok) return { ok: false, failure: "invalid-design" };
  return {
    ok: true,
    design: answer.design,
    spread: createSpreadFromLayout({
      layout: laidOut.layout,
      createId: deps.createId,
      mainQuestion: answer.design.mainQuestion.trim(),
    }),
  };
}
