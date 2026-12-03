import {
  MAX_DESIGN_RATIONALE_LENGTH,
  MAX_DESIGNED_POSITIONS,
  MAX_POSITION_REASON_LENGTH,
  MAX_SITUATION_LENGTH,
} from "@/domain/spread/design/designLimits";
import {
  fitsShape,
  SPREAD_SHAPES,
  type SpreadShapeId,
} from "@/domain/spread/design/spreadShapes";
import { countCharacters } from "@/domain/spread/spread";
import type { TemplatePosition } from "@/domain/spread/templates";
import {
  MAX_MAIN_QUESTION_LENGTH,
  MAX_POSITION_NAME_LENGTH,
  MAX_QUESTION_LENGTH,
} from "@/domain/spread/types";

/** One position of a designed spread, with why it is there. */
export interface DesignedPosition {
  readonly name: string;
  readonly question: string;
  readonly reason: string;
}

/**
 * A spread designed for one reader's situation: what it asks overall, the
 * shape its cards make, why, and its positions in the shape's reading order.
 */
export interface SpreadDesign {
  readonly mainQuestion: string;
  readonly shape: SpreadShapeId;
  readonly rationale: string;
  readonly positions: readonly DesignedPosition[];
}

export type SituationCheck =
  | { readonly ok: true; readonly situation: string }
  | { readonly ok: false; readonly code: "empty" | "too-long" };

/** The reader's account, trimmed, if it is one a design can start from. */
export function checkSituation(text: string): SituationCheck {
  const situation = text.trim();
  if (situation.length === 0) return { ok: false, code: "empty" };
  if (countCharacters(situation) > MAX_SITUATION_LENGTH) {
    return { ok: false, code: "too-long" };
  }
  return { ok: true, situation };
}

export type SpreadDesignIssue =
  | { readonly code: "count-does-not-fit-shape" }
  | { readonly code: "main-question-length" }
  | { readonly code: "rationale-length" }
  | { readonly code: "name-length"; readonly index: number }
  | { readonly code: "question-length"; readonly index: number }
  | { readonly code: "reason-length"; readonly index: number };

/** Whether `text`, trimmed, is 1 to `max` characters. */
function fills(text: string, max: number): boolean {
  const length = countCharacters(text.trim());
  return length > 0 && length <= max;
}

/**
 * Everything wrong with a design, so a caller can reject one that would not
 * make a whole spread. Positions are numbered from 1, as readers see them.
 */
export function spreadDesignIssues(
  design: SpreadDesign,
): readonly SpreadDesignIssue[] {
  const issues: SpreadDesignIssue[] = [];
  const count = design.positions.length;
  if (
    count > MAX_DESIGNED_POSITIONS ||
    !fitsShape(SPREAD_SHAPES[design.shape], count)
  ) {
    issues.push({ code: "count-does-not-fit-shape" });
  }
  if (!fills(design.mainQuestion, MAX_MAIN_QUESTION_LENGTH)) {
    issues.push({ code: "main-question-length" });
  }
  if (!fills(design.rationale, MAX_DESIGN_RATIONALE_LENGTH)) {
    issues.push({ code: "rationale-length" });
  }
  design.positions.forEach((position, order) => {
    const index = order + 1;
    if (!fills(position.name, MAX_POSITION_NAME_LENGTH)) {
      issues.push({ code: "name-length", index });
    }
    if (!fills(position.question, MAX_QUESTION_LENGTH)) {
      issues.push({ code: "question-length", index });
    }
    if (!fills(position.reason, MAX_POSITION_REASON_LENGTH)) {
      issues.push({ code: "reason-length", index });
    }
  });
  return issues;
}

export type DesignLayout =
  | { readonly ok: true; readonly layout: readonly TemplatePosition[] }
  | { readonly ok: false; readonly issues: readonly SpreadDesignIssue[] };

/** The design laid out on the table in its shape, if it is a whole one. */
export function layOutDesign(design: SpreadDesign): DesignLayout {
  const issues = spreadDesignIssues(design);
  if (issues.length > 0) return { ok: false, issues };
  const places = SPREAD_SHAPES[design.shape].place(design.positions.length);
  return {
    ok: true,
    layout: Object.freeze(
      design.positions.map((position, order) => {
        const place = places[order] ?? { x: 0.5, y: 0.5 };
        return Object.freeze({
          name: position.name.trim(),
          question: position.question.trim(),
          x: place.x,
          y: place.y,
          rotation: 0,
        });
      }),
    ),
  };
}
