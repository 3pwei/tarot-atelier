import type { Page, Route } from "@playwright/test";
import { SPREAD_DESIGNS_ROUTE } from "../../src/application/reading/readingEndpoint";
import type { SpreadDesignUnavailableReason } from "../../src/application/ports/spreadDesigner";
import { SAMPLE_SPREAD_DESIGN } from "../../src/application/testing/fakeSpreadDesigner";

export type DesignEndpointAnswer =
  | { readonly kind: "design" }
  | {
      readonly kind: "refusal";
      readonly status: number;
      readonly reason: SpreadDesignUnavailableReason;
    };

/**
 * Answers the spread-design endpoint in the page, as the server would, and
 * returns every situation it was sent.
 */
export async function answerDesigns(
  page: Page,
  answer: DesignEndpointAnswer = { kind: "design" },
): Promise<string[]> {
  const received: string[] = [];
  await page.route(`**/${SPREAD_DESIGNS_ROUTE}`, async (route: Route) => {
    const body = route.request().postDataJSON() as { situation: string };
    received.push(body.situation);
    await (answer.kind === "design"
      ? route.fulfill({ json: { design: SAMPLE_SPREAD_DESIGN } })
      : route.fulfill({
          status: answer.status,
          json: { reason: answer.reason },
        }));
  });
  return received;
}
