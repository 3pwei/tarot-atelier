/**
 * Models sometimes wrap JSON in a code fence, add a sentence around it or
 * show their reasoning first. Keeps only the outermost object.
 */
export function jsonObjectIn(text: string): string | undefined {
  const withoutReasoning = text.replace(/<think>[\s\S]*?<\/think>/gu, "");
  const start = withoutReasoning.indexOf("{");
  const end = withoutReasoning.lastIndexOf("}");
  return start >= 0 && end > start
    ? withoutReasoning.slice(start, end + 1)
    : undefined;
}

export type ModelJsonParse =
  { readonly ok: true; readonly value: unknown } | { readonly ok: false };

/** The outermost JSON object in a model's answer, parsed. */
export function parseModelJson(text: string): ModelJsonParse {
  const json = jsonObjectIn(text);
  if (json === undefined) return { ok: false };
  try {
    return { ok: true, value: JSON.parse(json) };
  } catch {
    return { ok: false };
  }
}
