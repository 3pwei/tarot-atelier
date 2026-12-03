import { MAX_SITUATION_LENGTH } from "@/domain/spread/design/designLimits";

/**
 * Every word the letter page shows or reads aloud. The reader writes to an
 * unnamed fortune-teller, whose reply is a spread drawn for their situation.
 */
export const LETTER_COPY = Object.freeze({
  intro:
    "有些心事，要寫下來才看得清。把你的處境寫成一封信寄給占卜師，回信裡會有一個專為你排的牌陣：抽幾張、放在哪裡、每張牌要問什麼。",
  situationLabel: "親愛的占卜師：",
  situationHint: `寫下發生了什麼、你在意什麼、卡在哪裡。最多 ${MAX_SITUATION_LENGTH} 字，只用來設計牌陣，不會保存。`,
  counter: (count: number) => `${count} / ${MAX_SITUATION_LENGTH}`,
  submit: "封好寄出",
  emptySituation: "信紙還是空白的，先寫下你的處境。",
  situationTooLong: `這封信有點長，請精簡到 ${MAX_SITUATION_LENGTH} 字以內。`,
  designing: "信在路上……",
  cancel: "收回這封信",
  replyArrived: "占卜師的回信到了。",
  reply: "占卜師的回信",
  mainQuestion: "這封信真正想問的",
  rationale: "為什麼這樣排",
  positions: "每張牌要問的事",
  preview: "牌陣排列",
  use: "照著回信抽牌",
  redescribe: "重寫一封",
  retry: "再寄一次",
  toContents: "改從牌陣目錄選",
  failures: Object.freeze({
    "visitor-limit": "今天能寄的信已經寄完了，明天再寫吧。",
    "daily-limit": "占卜師今天收到的信太多了，明天再寄吧。",
    unavailable: "信暫時寄不出去，請稍後再試。",
  }),
  spreadName: "回信牌陣",
  backToDesign: "回到占卜師的回信",
  entertainment:
    "占卜師不預言未來，只幫你把問題問清楚。牌陣與解讀僅供娛樂與自我反思。",
});
