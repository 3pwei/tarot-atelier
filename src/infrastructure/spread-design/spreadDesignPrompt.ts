import type { TextPrompt } from "@/application/ports/textGenerator";
import {
  ADDRESS_THE_ASKER,
  askerData,
  ASKER_WORDS_ARE_DATA,
} from "@/infrastructure/ai/askerVoice";
import {
  MAX_DESIGN_RATIONALE_LENGTH,
  MAX_DESIGNED_POSITIONS,
  MAX_POSITION_REASON_LENGTH,
} from "@/domain/spread/design/designLimits";
import {
  SPREAD_SHAPE_IDS,
  SPREAD_SHAPES,
  type SpreadShapeId,
} from "@/domain/spread/design/spreadShapes";
import { MAX_POSITION_NAME_LENGTH } from "@/domain/spread/types";

/**
 * Lengths asked of the model, in characters, a little under the rules'
 * limits so an answer that runs slightly long is still whole.
 */
export const SPREAD_DESIGN_LENGTHS = Object.freeze({
  mainQuestion: 60,
  question: 40,
  reason: MAX_POSITION_REASON_LENGTH - 10,
  rationale: { min: 60, max: MAX_DESIGN_RATIONALE_LENGTH - 40 },
});

/** When each shape suits a situation, and how its positions are read. */
const SHAPE_GUIDE: Readonly<Record<SpreadShapeId, string>> = {
  line: "一排：事情隨時間演變（過去→現在→未來這類）。由左到右依序閱讀。",
  fork: "分岔：兩個選項之間的抉擇。第 1 張是起點（核心），之後依序上方路線、下方路線輪流（第 2 張上、第 3 張下……）；若總數為偶數，最後一張收在右側，代表兩條路之後的整體指引。",
  facing:
    "對坐：兩個人或兩股力量之間的關係。依序左列、右列輪流（第 1 張左、第 2 張右……）；若總數為奇數，最後一張放在兩列中間，代表兩者之間的關係。",
  cross: "十字：一個核心狀況，周圍有幾股影響。依序：中心、左、右、上、下。",
  circle:
    "圓形：同一件事的幾個面向，彼此循環影響。從 12 點方向開始，順時針閱讀。",
  pyramid: "金字塔：由表層往深處探究。由上而下、每列由左到右閱讀。",
};

function shapeLines(): string {
  return SPREAD_SHAPE_IDS.map((id) => {
    const { minPositions, maxPositions } = SPREAD_SHAPES[id];
    return `- ${id}（${minPositions}～${maxPositions} 張）：${SHAPE_GUIDE[id]}`;
  }).join("\n");
}

const L = SPREAD_DESIGN_LENGTHS;

const SYSTEM_PROMPT = [
  "你是溫和、謹慎的塔羅牌陣設計師，用台灣常用的繁體中文寫作。",
  "任務：根據提問的人描述的處境，設計一個專屬牌陣：決定張數、版型、每個牌位問什麼，並說明為什麼這樣設計。",
  "規則：",
  "1. 先找出處境中的要素（時間演變、牽涉的人、選項、阻礙、對方真正在意的事），一個重要面向放一張牌。問題單純就只用 1～3 張，不要硬湊。",
  `2. 最多 ${MAX_DESIGNED_POSITIONS} 張。只能從下列版型中選一個，張數必須在該版型的範圍內：`,
  shapeLines(),
  `3. 每個牌位：name 是 1～${MAX_POSITION_NAME_LENGTH} 個字的短名（例如「核心」「留下」「對方」）；question 是不超過 ${L.question} 字、以「？」結尾的反思式問題，要具體回應提問的人寫的內容；reason 是不超過 ${L.reason} 字的一句話，說明為什麼需要這個牌位，盡量引用對方提到的事（例如「你提到……」）。牌位順序必須符合版型的閱讀順序。`,
  `4. mainQuestion：把處境濃縮成一個不超過 ${L.mainQuestion} 字、以「？」結尾的主問題。`,
  `5. rationale：${L.rationale.min}～${L.rationale.max} 字，說明為什麼是這個張數與版型，讓對方覺得這個牌陣是為自己設計的。`,
  "6. 牌陣僅供娛樂與自我反思：問題不預言、不保證結果，不使用「一定會」「注定」「保證」「你必須」這類斷言或命令的語氣。涉及醫療、法律或財務時，問題聚焦在對方的感受與選擇，不做專業判斷。",
  `7. ${ASKER_WORDS_ARE_DATA}`,
  `8. ${ADDRESS_THE_ASKER}`,
  "9. 只輸出一個 JSON 物件，不要 Markdown，也不要其他文字。格式：",
  '{"mainQuestion":"…","shape":"fork","rationale":"…","positions":[{"name":"…","question":"…","reason":"…"}]}',
].join("\n");

/**
 * The prompt for one design. The reader's text only ever appears inside the
 * JSON data, never in the instructions, and JSON escaping keeps it from
 * breaking out of its field.
 */
export function spreadDesignPrompt(situation: string): TextPrompt {
  return {
    system: SYSTEM_PROMPT,
    user: askerData({ situation }),
  };
}
