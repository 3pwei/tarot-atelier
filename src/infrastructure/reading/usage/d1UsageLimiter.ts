import type {
  UsageAllowanceReader,
  UsageClaim,
  UsageLimiter,
} from "@/application/ports/usageLimiter";
import {
  allowanceOf,
  type ReadingAllowance,
} from "@/domain/reading/readingAllowance";

/** The part of Cloudflare's D1 binding this adapter uses. */
export interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface D1PreparedStatement {
  bind(...values: readonly (string | number)[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<unknown>;
}

/**
 * What a set of counters counts, as a prefix to its subjects. Readings keep
 * the subjects they had before anything else was counted, so their rows
 * need no migration.
 */
export const USAGE_SCOPES = Object.freeze({
  reading: "",
  spreadDesign: "spread-design:",
});

export type UsageScope = keyof typeof USAGE_SCOPES;

export interface UsageLimits {
  /** Uses the whole site may serve per day. */
  readonly daily: number;
  /** Uses one visitor may get per day. */
  readonly perVisitor: number;
  /** What is counted; each scope has limits of its own. */
  readonly scope: UsageScope;
}

/** The counter row for the whole site; visitor keys are hex, never this. */
const SITE_SUBJECT = "site";

/** How many past days of counters are kept; older rows are deleted. */
const KEPT_DAYS = 2;

/**
 * Versioned schema of the usage store. Add a migration to change it; never
 * edit one that has shipped.
 */
export const USAGE_MIGRATIONS: readonly (readonly string[])[] = Object.freeze([
  [
    `CREATE TABLE reading_usage (
      day TEXT NOT NULL,
      subject TEXT NOT NULL,
      count INTEGER NOT NULL,
      PRIMARY KEY (day, subject)
    )`,
  ],
]);

const CLAIM = `INSERT INTO reading_usage (day, subject, count) VALUES (?1, ?2, 1)
  ON CONFLICT (day, subject) DO UPDATE SET count = count + 1 WHERE count < ?3
  RETURNING count`;

const RELEASE = `UPDATE reading_usage SET count = count - 1
  WHERE day = ?1 AND subject = ?2 AND count > 0`;

const COUNT = `SELECT count FROM reading_usage WHERE day = ?1 AND subject = ?2`;

function daysBefore(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

/**
 * Brings the store up to the latest schema. Safe to run on every cold start:
 * applied versions are recorded and skipped.
 */
export async function migrateUsageStore(db: D1Database): Promise<void> {
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS usage_schema (version INTEGER NOT NULL PRIMARY KEY)",
    )
    .run();
  const applied = await db
    .prepare("SELECT MAX(version) AS version FROM usage_schema")
    .first<{ version: number | null }>();
  const current = applied?.version ?? 0;
  for (const [offset, statements] of USAGE_MIGRATIONS.entries()) {
    const version = offset + 1;
    if (version <= current) continue;
    for (const statement of statements) await db.prepare(statement).run();
    await db
      .prepare("INSERT INTO usage_schema (version) VALUES (?1)")
      .bind(version)
      .run();
  }
}

/**
 * Daily AI limits kept in Cloudflare D1, one scope per limiter. Each claim is one atomic
 * upsert that only counts while under the limit, so concurrent requests
 * cannot push a counter past it.
 */
export class D1UsageLimiter implements UsageLimiter, UsageAllowanceReader {
  readonly #db: D1Database;
  readonly #limits: UsageLimits;

  constructor(db: D1Database, limits: UsageLimits) {
    this.#db = db;
    this.#limits = limits;
  }

  async claim(visitor: string, day: string): Promise<UsageClaim> {
    const site = this.#subject(SITE_SUBJECT);
    if (!(await this.#count(day, site, this.#limits.daily))) {
      return "daily-limit";
    }
    if (
      !(await this.#count(day, this.#subject(visitor), this.#limits.perVisitor))
    ) {
      // The site's count was taken for a use that will not happen.
      await this.#uncount(day, site);
      return "visitor-limit";
    }
    return "granted";
  }

  async release(visitor: string, day: string): Promise<void> {
    await this.#uncount(day, this.#subject(visitor));
    await this.#uncount(day, this.#subject(SITE_SUBJECT));
  }

  async allowance(visitor: string, day: string): Promise<ReadingAllowance> {
    const [used, siteUsed] = await Promise.all([
      this.#used(day, this.#subject(visitor)),
      this.#used(day, this.#subject(SITE_SUBJECT)),
    ]);
    return allowanceOf({
      perVisitor: this.#limits.perVisitor,
      used,
      siteDaily: this.#limits.daily,
      siteUsed,
    });
  }

  /** Deletes counters older than the days kept; call once in a while. */
  async forgetBefore(day: string): Promise<void> {
    await this.#db
      .prepare("DELETE FROM reading_usage WHERE day < ?1")
      .bind(daysBefore(day, KEPT_DAYS))
      .run();
  }

  #subject(subject: string): string {
    return `${USAGE_SCOPES[this.#limits.scope]}${subject}`;
  }

  async #uncount(day: string, subject: string): Promise<void> {
    await this.#db.prepare(RELEASE).bind(day, subject).run();
  }

  async #used(day: string, subject: string): Promise<number> {
    const row = await this.#db
      .prepare(COUNT)
      .bind(day, subject)
      .first<{ count: number }>();
    return row?.count ?? 0;
  }

  async #count(day: string, subject: string, limit: number): Promise<boolean> {
    const row = await this.#db
      .prepare(CLAIM)
      .bind(day, subject, limit)
      .first<{ count: number }>();
    return row !== null;
  }
}
