import {
  NO_READING_ALLOWANCE,
  type ReadingAllowanceSource,
} from "@/application/ports/readingAllowanceSource";
import type { ReadingProvider } from "@/application/ports/readingProvider";
import { FallbackReadingProvider } from "@/application/reading/fallbackReadingProvider";
import type { DeckRegistry } from "@/domain/deck/deckRegistry";
import type { BrowserReadingConfig } from "@/infrastructure/config/readingConfig";
import { HttpReadingAllowanceSource } from "@/infrastructure/reading/httpReadingAllowanceSource";
import { HttpReadingProvider } from "@/infrastructure/reading/httpReadingProvider";
import { PrewrittenReadingProvider } from "@/infrastructure/reading/prewrittenReadingProvider";

/**
 * The browser's reading provider: pre-written readings alone when AI
 * readings are off; otherwise AI, with pre-written readings standing in for
 * a failed AI reading only where `sampleFallback` is on.
 */
export function createBrowserReadingProvider(
  registry: DeckRegistry,
  config: Pick<
    BrowserReadingConfig,
    "aiReadings" | "sampleFallback" | "endpoint" | "timeoutMs"
  >,
): ReadingProvider {
  const prewritten = new PrewrittenReadingProvider(registry);
  if (!config.aiReadings) return prewritten;
  const ai = new HttpReadingProvider({
    endpoint: config.endpoint,
    timeoutMs: config.timeoutMs,
  });
  return config.sampleFallback
    ? new FallbackReadingProvider(ai, prewritten)
    : ai;
}

/** Where the browser reads free AI readings left: nowhere without AI readings. */
export function createBrowserReadingAllowance(
  config: Pick<BrowserReadingConfig, "aiReadings" | "allowanceEndpoint">,
): ReadingAllowanceSource {
  return config.aiReadings
    ? new HttpReadingAllowanceSource({ endpoint: config.allowanceEndpoint })
    : NO_READING_ALLOWANCE;
}
