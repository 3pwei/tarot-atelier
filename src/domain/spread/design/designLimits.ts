import { MAX_SPREAD_POSITIONS } from "@/domain/spread/types";

/**
 * How far a designed spread may go. Fewer cards than a hand-made spread
 * allows keeps each design, and the reading that follows, short enough to
 * write in full and cheap enough to offer every reader.
 */
export const MAX_DESIGNED_POSITIONS = Math.min(7, MAX_SPREAD_POSITIONS);

/** The reader's account of their situation, in characters. */
export const MAX_SITUATION_LENGTH = 500;

/** Why a position is there, in one sentence. */
export const MAX_POSITION_REASON_LENGTH = 60;

/** Why the spread has this many cards in this shape. */
export const MAX_DESIGN_RATIONALE_LENGTH = 200;
