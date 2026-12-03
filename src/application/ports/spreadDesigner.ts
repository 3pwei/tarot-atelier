import type { SpreadDesign } from "@/domain/spread/design/spreadDesign";

/** Why no design came back; the reader may try again later or design by hand. */
export type SpreadDesignUnavailableReason =
  /** This reader has used today's designs. */
  | "visitor-limit"
  /** The site has used today's designs. */
  | "daily-limit"
  /** The designer could not answer, for any other reason. */
  | "unavailable";

export type SpreadDesignAnswer =
  /** What the designer proposed; not yet checked against the rules. */
  | { readonly ok: true; readonly design: SpreadDesign }
  | { readonly ok: false; readonly reason: SpreadDesignUnavailableReason };

/**
 * Designs a spread for a reader's situation, typically with a language
 * model. Answers rather than throws for every expected failure; rejects
 * only with an `AbortError` when `signal` is aborted.
 */
export interface SpreadDesigner {
  design(situation: string, signal?: AbortSignal): Promise<SpreadDesignAnswer>;
}
