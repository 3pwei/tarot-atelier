import type { ReadingAllowance } from "@/domain/reading/readingAllowance";

export type UsageClaim = "granted" | "visitor-limit" | "daily-limit";

/** Counts AI uses per visitor and for the whole site, per day. */
export interface UsageLimiter {
  /**
   * Counts one use for `visitor` on `day` when both the visitor's and the
   * site's limits allow it; counts nothing otherwise.
   */
  claim(visitor: string, day: string): Promise<UsageClaim>;
  /**
   * Gives back a granted use that served nothing, such as a failed AI call,
   * so a failure never costs the visitor one of their uses.
   */
  release(visitor: string, day: string): Promise<void>;
}

/** Reads how many uses a visitor has left, without counting one. */
export interface UsageAllowanceReader {
  allowance(visitor: string, day: string): Promise<ReadingAllowance>;
}
