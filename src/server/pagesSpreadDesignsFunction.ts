import { handleSpreadDesignsRequest } from "@/server/spreadDesignsEndpoint";

/**
 * Cloudflare Pages Function entry. The site scripts bundle this file and
 * place it at functions/<slug>/api/v1/spread-designs.js.
 */
export function onRequestPost(context: {
  readonly request: Request;
  readonly env: unknown;
}): Promise<Response> {
  return handleSpreadDesignsRequest(context.request, context.env, {
    now: () => new Date(),
    clock: () => performance.now(),
    log: (event) => console.log(JSON.stringify(event)),
  });
}
