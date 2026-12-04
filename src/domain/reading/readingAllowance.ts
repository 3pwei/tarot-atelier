/**
 * How many free AI readings a visitor has left today, out of how many a
 * visitor gets each day.
 */
export interface ReadingAllowance {
  /** Free AI readings a visitor gets each day. */
  readonly limit: number;
  /** Of those, how many are left today; never below 0 or above `limit`. */
  readonly remaining: number;
}

/**
 * Where a visitor stands with today's free readings: several left, the last
 * one, or none.
 */
export type AllowanceStanding = "available" | "last" | "used-up";

export function standingOf(allowance: ReadingAllowance): AllowanceStanding {
  if (allowance.remaining <= 0) return "used-up";
  return allowance.remaining === 1 ? "last" : "available";
}

/**
 * The allowance for a visitor who has used `used` of `perVisitor` today, on
 * a site that has used `siteUsed` of `siteDaily`: a visitor never has more
 * left than the site does.
 */
export function allowanceOf(counts: {
  readonly perVisitor: number;
  readonly used: number;
  readonly siteDaily: number;
  readonly siteUsed: number;
}): ReadingAllowance {
  const visitorLeft = counts.perVisitor - counts.used;
  const siteLeft = counts.siteDaily - counts.siteUsed;
  return {
    limit: counts.perVisitor,
    remaining: Math.max(0, Math.min(visitorLeft, siteLeft, counts.perVisitor)),
  };
}
