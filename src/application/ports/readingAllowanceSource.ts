import type { ReadingAllowance } from "@/domain/reading/readingAllowance";

/** Tells the interface how many free AI readings the visitor has left. */
export interface ReadingAllowanceSource {
  /**
   * Today's allowance, or `undefined` where there is none to show: AI
   * readings are off, or the count could not be read right now.
   */
  current(signal?: AbortSignal): Promise<ReadingAllowance | undefined>;
}

/** For builds without AI readings: there is never an allowance to show. */
export const NO_READING_ALLOWANCE: ReadingAllowanceSource = Object.freeze({
  current: async () => undefined,
});
