/**
 * Where the reading endpoint is served, below the site's base path, and the
 * build switch that makes the browser call it. The browser and the build
 * scripts both read this file, so it has no imports.
 */
export const READINGS_ROUTE = "api/v1/readings";

/** Where a visitor reads how many free AI readings they have left today. */
export const READING_ALLOWANCE_ROUTE = "api/v1/reading-allowance";

/** Where spreads are designed for a reader's situation, beside readings. */
export const SPREAD_DESIGNS_ROUTE = "api/v1/spread-designs";

/**
 * NEXT_PUBLIC_AI_READINGS has this value in builds that ship the AI
 * endpoints (readings and spread designs).
 */
export const AI_READINGS_ON = "on";
