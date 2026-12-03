import type {
  SpreadDesignAnswer,
  SpreadDesigner,
} from "@/application/ports/spreadDesigner";
import type { SpreadDesign } from "@/domain/spread/design/spreadDesign";

/** A choice between two paths, as a designer might propose it. */
export const SAMPLE_SPREAD_DESIGN: SpreadDesign = Object.freeze({
  mainQuestion: "我該留在現在的公司，還是去新創？",
  shape: "fork",
  rationale:
    "你的問題是兩條路之間的選擇，所以讓兩條路並排對照，並從你真正在意的事情開始。",
  positions: Object.freeze([
    {
      name: "核心",
      question: "這次猶豫背後，我真正在意的是什麼？",
      reason: "你提到怕後悔，先看清後悔的是什麼。",
    },
    {
      name: "留下",
      question: "留在現在的公司，會給我什麼、讓我失去什麼？",
      reason: "兩條路用同樣的標準來看。",
    },
    {
      name: "離開",
      question: "去新創，會給我什麼、讓我失去什麼？",
      reason: "與留下的那張對照。",
    },
  ]),
});

/**
 * A designer that answers what it is told and remembers what it was asked,
 * for tests and for working on the page without a model.
 */
export class FakeSpreadDesigner implements SpreadDesigner {
  readonly situations: string[] = [];
  answer: SpreadDesignAnswer;

  constructor(
    answer: SpreadDesignAnswer = { ok: true, design: SAMPLE_SPREAD_DESIGN },
  ) {
    this.answer = answer;
  }

  async design(
    situation: string,
    signal?: AbortSignal,
  ): Promise<SpreadDesignAnswer> {
    signal?.throwIfAborted();
    this.situations.push(situation);
    return this.answer;
  }
}
