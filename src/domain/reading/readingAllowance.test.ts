import { describe, expect, it } from "vitest";
import { allowanceOf, standingOf } from "@/domain/reading/readingAllowance";

describe("allowanceOf", () => {
  it("leaves what the visitor has not used", () => {
    expect(
      allowanceOf({ perVisitor: 5, used: 2, siteDaily: 150, siteUsed: 40 }),
    ).toEqual({ limit: 5, remaining: 3 });
  });

  it("never leaves a visitor more than the site has left", () => {
    expect(
      allowanceOf({ perVisitor: 5, used: 0, siteDaily: 150, siteUsed: 149 }),
    ).toEqual({ limit: 5, remaining: 1 });
  });

  it("never goes below none or above the daily limit", () => {
    expect(
      allowanceOf({ perVisitor: 5, used: 7, siteDaily: 150, siteUsed: 0 }),
    ).toEqual({ limit: 5, remaining: 0 });
    expect(
      allowanceOf({ perVisitor: 5, used: -1, siteDaily: 150, siteUsed: 0 }),
    ).toEqual({ limit: 5, remaining: 5 });
  });
});

describe("standingOf", () => {
  it("names several left, the last one and none", () => {
    expect(standingOf({ limit: 5, remaining: 3 })).toBe("available");
    expect(standingOf({ limit: 5, remaining: 1 })).toBe("last");
    expect(standingOf({ limit: 5, remaining: 0 })).toBe("used-up");
  });
});
