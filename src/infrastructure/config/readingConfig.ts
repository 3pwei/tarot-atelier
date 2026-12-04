import {
  AI_READINGS_ON,
  READING_ALLOWANCE_ROUTE,
  READINGS_ROUTE,
  SPREAD_DESIGNS_ROUTE,
} from "@/application/reading/readingEndpoint";
import { READING_WAIT_MS } from "@/application/reading/readingsApi";
import { SPREAD_DESIGN_WAIT_MS } from "@/application/spread-design/spreadDesignsApi";
import { PUBLIC_BASE_PATH } from "@/shared/config/publicBasePath";

/**
 * How the browser reads spreads, fixed at build time. The site scripts turn
 * AI readings on for builds that ship the reading endpoint; anything else,
 * such as `next dev`, reads with pre-written content only.
 */
export interface BrowserReadingConfig {
  readonly aiReadings: boolean;
  /**
   * Whether a pre-written sample stands in when an AI reading fails. Off:
   * testers took samples for readings that ignored their question, so a
   * failure now asks the player to try again (owner decision, 2026-12-04).
   */
  readonly sampleFallback: boolean;
  readonly endpoint: string;
  readonly timeoutMs: number;
  /** Where the visitor's free AI readings left today are read. */
  readonly allowanceEndpoint: string;
  /** Spreads are designed only where AI readings are on. */
  readonly spreadDesigns: {
    readonly endpoint: string;
    readonly timeoutMs: number;
  };
}

export const browserReadingConfig: BrowserReadingConfig = Object.freeze({
  // Next.js inlines NEXT_PUBLIC_ values only when read by their full name.
  aiReadings: process.env.NEXT_PUBLIC_AI_READINGS === AI_READINGS_ON,
  sampleFallback: false,
  endpoint: `${PUBLIC_BASE_PATH}/${READINGS_ROUTE}`,
  timeoutMs: READING_WAIT_MS.browser,
  allowanceEndpoint: `${PUBLIC_BASE_PATH}/${READING_ALLOWANCE_ROUTE}`,
  spreadDesigns: Object.freeze({
    endpoint: `${PUBLIC_BASE_PATH}/${SPREAD_DESIGNS_ROUTE}`,
    timeoutMs: SPREAD_DESIGN_WAIT_MS.browser,
  }),
});
