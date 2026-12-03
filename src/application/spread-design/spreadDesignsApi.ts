import { z } from "zod";
import { AI_ENDPOINT_STATUS } from "@/application/reading/readingsApi";
import type { SpreadDesignUnavailableReason } from "@/application/ports/spreadDesigner";
import {
  MAX_DESIGN_RATIONALE_LENGTH,
  MAX_DESIGNED_POSITIONS,
  MAX_POSITION_REASON_LENGTH,
  MAX_SITUATION_LENGTH,
} from "@/domain/spread/design/designLimits";
import type { SpreadDesign } from "@/domain/spread/design/spreadDesign";
import { SPREAD_SHAPE_IDS } from "@/domain/spread/design/spreadShapes";
import {
  MAX_MAIN_QUESTION_LENGTH,
  MAX_POSITION_NAME_LENGTH,
  MAX_QUESTION_LENGTH,
} from "@/domain/spread/types";

/**
 * The spread-design endpoint's wire format, shared by the server that
 * answers and the browser that asks. The domain's rules still decide whether
 * a design is whole; these schemas only check its shape and lengths.
 */

/** Largest request body accepted: 500 characters of any script fit easily. */
export const MAX_SPREAD_DESIGN_REQUEST_BYTES = 4_096;

/**
 * How long a design may take. The server gives the model two tries, each
 * cut off in time for both to finish before the browser stops waiting.
 */
export const SPREAD_DESIGN_WAIT_MS = Object.freeze({
  /** Longest one model call may take on the server. */
  perAttempt: 20_000,
  /** When the browser gives up on the endpoint. */
  browser: 45_000,
});

const characters = (max: number) =>
  z.string().refine((text) => Array.from(text).length <= max, {
    message: `Must be at most ${max} characters`,
  });

export const spreadDesignRequestSchema = z.strictObject({
  situation: characters(MAX_SITUATION_LENGTH),
});

export type SpreadDesignRequest = z.infer<typeof spreadDesignRequestSchema>;

export const spreadDesignSchema: z.ZodType<SpreadDesign> = z.strictObject({
  mainQuestion: characters(MAX_MAIN_QUESTION_LENGTH),
  shape: z.enum(SPREAD_SHAPE_IDS),
  rationale: characters(MAX_DESIGN_RATIONALE_LENGTH),
  positions: z
    .array(
      z.strictObject({
        name: characters(MAX_POSITION_NAME_LENGTH),
        question: characters(MAX_QUESTION_LENGTH),
        reason: characters(MAX_POSITION_REASON_LENGTH),
      }),
    )
    .min(1)
    .max(MAX_DESIGNED_POSITIONS),
});

export const spreadDesignsSuccessSchema = z.strictObject({
  design: spreadDesignSchema,
});

export const spreadDesignUnavailableReasonSchema = z.enum([
  "visitor-limit",
  "daily-limit",
  "unavailable",
] satisfies readonly SpreadDesignUnavailableReason[]);

/** Why no design was served; the browser says so and offers the library. */
export const spreadDesignsUnavailableSchema = z.strictObject({
  reason: spreadDesignUnavailableReasonSchema,
});

export type ServeSpreadDesignFailure =
  "invalid-request" | SpreadDesignUnavailableReason;

/** HTTP status for each outcome; the same as the reading endpoint's. */
export const SPREAD_DESIGNS_STATUS = Object.freeze({
  ...AI_ENDPOINT_STATUS,
} satisfies Record<
  ServeSpreadDesignFailure | "ok" | "forbidden-origin" | "too-large",
  number
>);
