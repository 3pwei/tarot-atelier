import { handleReadingAllowanceRequest } from "@/server/readingAllowanceEndpoint";

/**
 * Cloudflare Pages Function entry. The site scripts bundle this file and
 * place it at functions/<slug>/api/v1/reading-allowance.js.
 */
export function onRequestGet(context: {
  readonly request: Request;
  readonly env: unknown;
}): Promise<Response> {
  return handleReadingAllowanceRequest(context.request, context.env, {
    now: () => new Date(),
    log: (event) => console.log(JSON.stringify(event)),
  });
}
