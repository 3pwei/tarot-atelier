import { MAX_SITUATION_LENGTH } from "@/domain/spread/design/designLimits";

/** Every word the crystal ball's page shows or reads aloud. */
export const CRYSTAL_BALL_COPY = Object.freeze({
  intro: "把你此刻的處境告訴水晶球，它會為你排出一個專屬的牌陣。",
  situationLabel: "你的處境",
  situationHint: `最多 ${MAX_SITUATION_LENGTH} 字。水晶球只用它來設計牌陣，不會保存。`,
  counter: (count: number) => `${count} / ${MAX_SITUATION_LENGTH}`,
  submit: "請水晶球設計牌陣",
  emptySituation: "先寫下你的處境，水晶球才看得見。",
  situationTooLong: `請精簡到 ${MAX_SITUATION_LENGTH} 字以內。`,
  designing: "水晶球正在為你排牌……",
  cancel: "取消",
  mainQuestion: "主問題",
  rationale: "為什麼這樣排",
  positions: "牌位",
  preview: "牌陣排列",
  use: "用這個牌陣占卜",
  redescribe: "重新描述",
  retry: "再試一次",
  toContents: "改從牌陣目錄選",
  failures: Object.freeze({
    "visitor-limit": "今天的水晶球次數已經用完了，明天再來吧。",
    "daily-limit": "水晶球今天休息了，明天再來吧。",
    unavailable: "水晶球暫時看不清，請稍後再試。",
  }),
  spreadName: "水晶球牌陣",
  backToDesign: "回到水晶球的設計",
  entertainment: "牌陣與解讀僅供娛樂與自我反思。",
});
