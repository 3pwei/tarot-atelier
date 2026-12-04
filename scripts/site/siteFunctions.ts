import { rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { buildSync } from "esbuild";
import {
  READING_ALLOWANCE_ROUTE,
  READINGS_ROUTE,
  SPREAD_DESIGNS_ROUTE,
} from "../../src/application/reading/readingEndpoint.ts";
import type { SiteConfig } from "./siteConfig.ts";

/** Cloudflare Pages serves Functions from this folder at the project root. */
export const PAGES_FUNCTIONS_DIR = "functions";

/** One Pages Function: the route it answers and the file that answers it. */
export interface SiteFunction {
  readonly route: string;
  readonly entry: string;
}

const serverFile = (name: string) =>
  resolve(import.meta.dirname, "../../src/server", name);

/** The site's endpoints, each bundled to its own Pages Function. */
export const SITE_FUNCTIONS: readonly SiteFunction[] = Object.freeze([
  { route: READINGS_ROUTE, entry: serverFile("pagesReadingsFunction.ts") },
  {
    route: READING_ALLOWANCE_ROUTE,
    entry: serverFile("pagesReadingAllowanceFunction.ts"),
  },
  {
    route: SPREAD_DESIGNS_ROUTE,
    entry: serverFile("pagesSpreadDesignsFunction.ts"),
  },
]);

/** Bundles one function's `entry` into one file at `outFile`. */
export type BundleFunction = (entry: string, outFile: string) => void;

/** Where a function goes so Pages serves it at /<slug>/<route>. */
export function functionPath(
  site: Pick<SiteConfig, "slug">,
  route: string,
): string {
  return join(PAGES_FUNCTIONS_DIR, site.slug, `${route}.js`);
}

/**
 * One self-contained file, so Pages needs neither this repository's path
 * aliases nor its dependencies to deploy it.
 */
export const bundleSiteFunction: BundleFunction = (entry, outFile) => {
  buildSync({
    entryPoints: [entry],
    outfile: outFile,
    bundle: true,
    format: "esm",
    platform: "neutral",
    mainFields: ["module", "main"],
    conditions: ["worker", "browser"],
    target: "es2022",
    minify: true,
    legalComments: "none",
    logLevel: "warning",
  });
};

/**
 * Writes every endpoint below `rootDir`, replacing this site's earlier
 * functions so none survive a rename. Returns the files written.
 */
export function placeSiteFunctions(
  site: SiteConfig,
  rootDir: string,
  bundle: BundleFunction,
): readonly string[] {
  rmSync(join(rootDir, PAGES_FUNCTIONS_DIR, site.slug), {
    recursive: true,
    force: true,
  });
  return SITE_FUNCTIONS.map(({ route, entry }) => {
    const outFile = join(rootDir, functionPath(site, route));
    bundle(entry, outFile);
    return outFile;
  });
}
