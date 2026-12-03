import type { DesignSpreadOutcome } from "@/application/use-cases/designSpread";
import type { SpreadDesign } from "@/domain/spread/design/spreadDesign";
import type { Spread } from "@/domain/spread/types";

/** Why no design came back, as the page tells the reader. */
export type LetterFailure = "visitor-limit" | "daily-limit" | "unavailable";

/**
 * Where the reader is on the letter's page. The situation they wrote
 * is kept through every phase, so describing again starts from it. A reply
 * is opened once: `opened` stays true while the reader goes to the table and
 * back, so the envelope is not opened a second time.
 */
export type LetterState =
  | {
      readonly phase: "describing";
      readonly situation: string;
      readonly problem?: "empty" | "too-long";
    }
  | { readonly phase: "designing"; readonly situation: string }
  | {
      readonly phase: "failed";
      readonly situation: string;
      readonly failure: LetterFailure;
    }
  | {
      readonly phase: "designed" | "reading";
      readonly situation: string;
      readonly design: SpreadDesign;
      readonly spread: Spread;
      readonly opened: boolean;
    };

export type LetterAction =
  | { readonly type: "edit"; readonly situation: string }
  | { readonly type: "refuse"; readonly problem: "empty" | "too-long" }
  | { readonly type: "design" }
  | { readonly type: "answer"; readonly outcome: DesignSpreadOutcome }
  | { readonly type: "cancel" }
  | { readonly type: "open" }
  | { readonly type: "read" }
  | { readonly type: "leave-table" }
  | { readonly type: "describe-again" };

export const FIRST_LETTER_STATE: LetterState = Object.freeze({
  phase: "describing",
  situation: "",
});

function failureOf(outcome: DesignSpreadOutcome): LetterFailure {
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
export function letterReducer(
  state: LetterState,
  action: LetterAction,
): LetterState {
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
        return { phase: "designed", situation, design, spread, opened: false };
      }
      return action.outcome.failure === "cancelled"
        ? { phase: "describing", situation }
        : { phase: "failed", situation, failure: failureOf(action.outcome) };
    case "cancel":
      return state.phase === "designing"
        ? { phase: "describing", situation }
        : state;
    case "open":
      return state.phase === "designed" && !state.opened
        ? { ...state, opened: true }
        : state;
    case "read":
      return state.phase === "designed"
        ? { ...state, phase: "reading", opened: true }
        : state;
    case "leave-table":
      return state.phase === "reading"
        ? { ...state, phase: "designed" }
        : state;
    case "describe-again":
      return { phase: "describing", situation };
  }
}
