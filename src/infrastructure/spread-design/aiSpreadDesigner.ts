import {
  isAbortError,
  ReadingUnavailableError,
} from "@/application/ports/readingProvider";
import type {
  SpreadDesignAnswer,
  SpreadDesigner,
} from "@/application/ports/spreadDesigner";
import type { TextGenerator } from "@/application/ports/textGenerator";
import { spreadDesignSchema } from "@/application/spread-design/spreadDesignsApi";
import {
  spreadDesignIssues,
  type SpreadDesign,
} from "@/domain/spread/design/spreadDesign";
import { parseModelJson } from "@/infrastructure/ai/modelJson";
import { spreadDesignPrompt } from "@/infrastructure/spread-design/spreadDesignPrompt";

/** A first answer that breaks the rules gets one more try; then it fails. */
export const SPREAD_DESIGN_ATTEMPTS = 2;

/** Why an attempt failed, for the server log; never quotes model text. */
export type DesignAttemptProblem = "no-json" | "invalid-shape" | "design-rules";

export interface AiSpreadDesignerDeps {
  readonly log?: (record: {
    readonly attempt: number;
    readonly problem: DesignAttemptProblem;
  }) => void;
}

type Attempt =
  | { readonly ok: true; readonly design: SpreadDesign }
  | { readonly ok: false; readonly problem: DesignAttemptProblem };

/** A model's answer as a design, if it is one the rules accept. */
export function designFromAnswer(text: string): Attempt {
  const json = parseModelJson(text);
  if (!json.ok) return { ok: false, problem: "no-json" };
  const parsed = spreadDesignSchema.safeParse(json.value);
  if (!parsed.success) return { ok: false, problem: "invalid-shape" };
  return spreadDesignIssues(parsed.data).length === 0
    ? { ok: true, design: parsed.data }
    : { ok: false, problem: "design-rules" };
}

/**
 * Designs spreads with a language model. The model's answer must parse and
 * keep every rule; a broken answer is asked for once more.
 */
export class AiSpreadDesigner implements SpreadDesigner {
  readonly #generator: TextGenerator;
  readonly #deps: AiSpreadDesignerDeps;

  constructor(generator: TextGenerator, deps: AiSpreadDesignerDeps = {}) {
    this.#generator = generator;
    this.#deps = deps;
  }

  async design(
    situation: string,
    signal?: AbortSignal,
  ): Promise<SpreadDesignAnswer> {
    const prompt = spreadDesignPrompt(situation);
    for (let attempt = 1; attempt <= SPREAD_DESIGN_ATTEMPTS; attempt += 1) {
      let text: string;
      try {
        text = await this.#generator.generate(prompt, signal);
      } catch (error) {
        if (isAbortError(error) || signal?.aborted) throw error;
        return {
          ok: false,
          reason:
            error instanceof ReadingUnavailableError &&
            error.reason === "daily-limit"
              ? "daily-limit"
              : "unavailable",
        };
      }
      const answer = designFromAnswer(text);
      if (answer.ok) return answer;
      this.#deps.log?.({ attempt, problem: answer.problem });
    }
    return { ok: false, reason: "unavailable" };
  }
}
