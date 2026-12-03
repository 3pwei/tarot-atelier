import type { DesignSpreadOutcome } from "@/application/use-cases/designSpread";
import type { SpreadDesign } from "@/domain/spread/design/spreadDesign";
import type { Spread } from "@/domain/spread/types";

/** Why no design came back, as the page tells the reader. */
export type CrystalBallFailure =
  "visitor-limit" | "daily-limit" | "unavailable";

/**
 * Where the reader is on the crystal ball's page. The situation they wrote
 * is kept through every phase, so describing again starts from it.
 */
export type CrystalBallState =
  | {
      readonly phase: "describing";
      readonly situation: string;
      readonly problem?: "empty" | "too-long";
    }
  | { readonly phase: "designing"; readonly situation: string }
  | {
      readonly phase: "failed";
      readonly situation: string;
      readonly failure: CrystalBallFailure;
    }
  | {
      readonly phase: "designed" | "reading";
      readonly situation: string;
      readonly design: SpreadDesign;
      readonly spread: Spread;
    };

export type CrystalBallAction =
  | { readonly type: "edit"; readonly situation: string }
  | { readonly type: "refuse"; readonly problem: "empty" | "too-long" }
  | { readonly type: "design" }
  | { readonly type: "answer"; readonly outcome: DesignSpreadOutcome }
  | { readonly type: "cancel" }
  | { readonly type: "read" }
  | { readonly type: "leave-table" }
  | { readonly type: "describe-again" };

export const FIRST_CRYSTAL_BALL_STATE: CrystalBallState = Object.freeze({
  phase: "describing",
  situation: "",
});

function failureOf(outcome: DesignSpreadOutcome): CrystalBallFailure {
  if (outcome.ok) return "unavailable";
  switch (outcome.failure) {
    case "visitor-limit":
    case "daily-limit":
      return outcome.failure;
    default:
      return "unavailable";
  }
}

/** The page's next state; an action that does not fit the phase changes nothing. */
export function crystalBallReducer(
  state: CrystalBallState,
  action: CrystalBallAction,
): CrystalBallState {
  const { situation } = state;
  switch (action.type) {
    case "edit":
      return state.phase === "describing"
        ? { phase: "describing", situation: action.situation }
        : state;
    case "refuse":
      return state.phase === "describing"
        ? { phase: "describing", situation, problem: action.problem }
        : state;
    case "design":
      return state.phase === "describing" || state.phase === "failed"
        ? { phase: "designing", situation }
        : state;
    case "answer":
      if (state.phase !== "designing") return state;
      if (action.outcome.ok) {
        const { design, spread } = action.outcome;
        return { phase: "designed", situation, design, spread };
      }
      return action.outcome.failure === "cancelled"
        ? { phase: "describing", situation }
        : { phase: "failed", situation, failure: failureOf(action.outcome) };
    case "cancel":
      return state.phase === "designing"
        ? { phase: "describing", situation }
        : state;
    case "read":
      return state.phase === "designed"
        ? { ...state, phase: "reading" }
        : state;
    case "leave-table":
      return state.phase === "reading"
        ? { ...state, phase: "designed" }
        : state;
    case "describe-again":
      return { phase: "describing", situation };
  }
}
