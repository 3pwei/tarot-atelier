// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  bundleSiteFunction,
  functionPath,
  placeSiteFunctions,
  SITE_FUNCTIONS,
} from "./siteFunctions.ts";
import {
  fakeBundle,
  tempDir,
  testSite,
  writeFiles,
} from "./testing/fixtures.ts";

let root: string;
let cleanup: () => void;
beforeEach(() => {
  const dir = tempDir();
  root = dir.path;
  cleanup = dir.remove;
});
afterEach(() => cleanup());

describe("site functions", () => {
  it("live where Pages serves /tarot/api/v1/readings, reading-allowance and spread-designs", () => {
    expect(
      SITE_FUNCTIONS.map(({ route }) => functionPath(testSite, route)),
    ).toEqual([
      "functions/tarot/api/v1/readings.js",
      "functions/tarot/api/v1/reading-allowance.js",
      "functions/tarot/api/v1/spread-designs.js",
    ]);
  });

  it("replaces this site's earlier functions only", () => {
    writeFiles(root, {
      "functions/tarot/old.js": "stale",
      "functions/other/keep.js": "keep",
    });
    placeSiteFunctions(testSite, root, fakeBundle);
    expect(() => readFileSync(join(root, "functions/tarot/old.js"))).toThrow();
    expect(readFileSync(join(root, "functions/other/keep.js"), "utf8")).toBe(
      "keep",
    );
  });

  it("bundles each endpoint into one file with no path aliases or imports", () => {
    const files = placeSiteFunctions(testSite, root, bundleSiteFunction);
    expect(files).toHaveLength(SITE_FUNCTIONS.length);
    for (const file of files) {
      const bundle = readFileSync(file, "utf8");
      expect(bundle).toMatch(/export\s*\{[^}]*onRequest(Get|Post)/u);
      expect(bundle).not.toMatch(/from\s*"@\//u);
      expect(bundle).not.toMatch(/\bimport\s*["{*]/u);
    }
  });
});
