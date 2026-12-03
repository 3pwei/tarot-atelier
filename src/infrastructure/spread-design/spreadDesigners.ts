import type { SpreadDesigner } from "@/application/ports/spreadDesigner";
import type { BrowserReadingConfig } from "@/infrastructure/config/readingConfig";
import {
  HttpSpreadDesigner,
  UnavailableSpreadDesigner,
} from "@/infrastructure/spread-design/httpSpreadDesigner";

/**
 * The browser's spread designer: the site's endpoint where AI is on, and
 * one that always says it is unavailable otherwise.
 */
export function createBrowserSpreadDesigner(
  config: Pick<BrowserReadingConfig, "aiReadings" | "spreadDesigns">,
): SpreadDesigner {
  return config.aiReadings
    ? new HttpSpreadDesigner(config.spreadDesigns)
    : new UnavailableSpreadDesigner();
}
