import { describe, expect, it } from "vitest";
import {
  HttpSpreadDesigner,
  UnavailableSpreadDesigner,
} from "@/infrastructure/spread-design/httpSpreadDesigner";
import { createBrowserSpreadDesigner } from "@/infrastructure/spread-design/spreadDesigners";

const spreadDesigns = { endpoint: "/api/v1/spread-designs", timeoutMs: 1_000 };

describe("createBrowserSpreadDesigner", () => {
  it("asks the site's endpoint where AI is on", () => {
    expect(
      createBrowserSpreadDesigner({ aiReadings: true, spreadDesigns }),
    ).toBeInstanceOf(HttpSpreadDesigner);
  });

  it("is always unavailable where AI is off", () => {
    expect(
      createBrowserSpreadDesigner({ aiReadings: false, spreadDesigns }),
    ).toBeInstanceOf(UnavailableSpreadDesigner);
  });
});
