import { describe, expect, it } from "vitest";
import { standardRegistry } from "@/domain/reading/testing/readingFixtures";
import { NO_READING_ALLOWANCE } from "@/application/ports/readingAllowanceSource";
import { HttpReadingAllowanceSource } from "@/infrastructure/reading/httpReadingAllowanceSource";
import {
  createBrowserReadingAllowance,
  createBrowserReadingProvider,
} from "@/infrastructure/reading/readingProviders";

const config = { endpoint: "/api/v1/readings", timeoutMs: 1_000 };

describe("createBrowserReadingProvider", () => {
  it("reads with pre-written content alone when AI readings are off", () => {
    const provider = createBrowserReadingProvider(standardRegistry, {
      ...config,
      aiReadings: false,
      sampleFallback: true,
    });
    expect(provider).toMatchObject({ id: "prewritten", source: "prewritten" });
  });

  it("asks AI first and falls back to pre-written content when samples are on", () => {
    const provider = createBrowserReadingProvider(standardRegistry, {
      ...config,
      aiReadings: true,
      sampleFallback: true,
    });
    expect(provider).toMatchObject({ id: "http+prewritten", source: "ai" });
  });

  it("asks AI alone, with no sample in its place, when samples are paused", () => {
    const provider = createBrowserReadingProvider(standardRegistry, {
      ...config,
      aiReadings: true,
      sampleFallback: false,
    });
    expect(provider).toMatchObject({ id: "http", source: "ai" });
  });
});

describe("createBrowserReadingAllowance", () => {
  const allowanceEndpoint = "/api/v1/reading-allowance";

  it("has no allowance to show when AI readings are off", () => {
    expect(
      createBrowserReadingAllowance({ aiReadings: false, allowanceEndpoint }),
    ).toBe(NO_READING_ALLOWANCE);
  });

  it("reads the allowance from the site when AI readings are on", () => {
    expect(
      createBrowserReadingAllowance({ aiReadings: true, allowanceEndpoint }),
    ).toBeInstanceOf(HttpReadingAllowanceSource);
  });
});
