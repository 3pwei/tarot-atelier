/** Where the privacy notes live, below the site's base path. */
export const PRIVACY_PATH = "/privacy/";

/** One part of the privacy notes: what is handled, and how. */
export interface PrivacySection {
  readonly heading: string;
  readonly body: string;
}

/** Every player-facing word about privacy lives here. */
export const PRIVACY_COPY = Object.freeze({
  title: "Privacy",
  subtitle: "隱私說明",
  pageTitle: "隱私說明｜Tarot Atelier 塔羅工坊",
  description: "塔羅工坊如何處理你寫的問題、連線資訊與裝置上的紀錄。",
  back: "‹ 回到魔法書",
  link: "隱私說明",
  /** Under the letter and the reading, where the player writes or reads. */
  note: "你寫的內容只用來產生這次解讀，不會被保存，也不會拿去訓練 AI。",
  /** Change it whenever the sections change. */
  updated: "2026-12-04",
  updatedLabel: (date: string) => `最後更新 ${date}`,
  sections: Object.freeze<readonly PrivacySection[]>([
    {
      heading: "你寫的問題與信",
      body: "只在產生解讀時送出，交給第三方 AI 服務處理。我們不保存內容，該服務也承諾處理完即不保留、不用於訓練 AI。",
    },
    {
      heading: "連線資訊",
      body: "連線時，瀏覽器會送出網路位址、裝置類型等基本資訊，我們只用來讓網站正常運作與防止濫用，不用於其他用途。",
    },
    {
      heading: "歷史紀錄與偏好",
      body: "只存在你這台裝置的瀏覽器裡，清除瀏覽器資料就會消失。",
    },
    {
      heading: "分享",
      body: "只有你按下分享時才會產生圖片與文字，由你決定給誰。",
    },
    {
      heading: "不追蹤",
      body: "沒有廣告，也不使用追蹤用的 cookie 或分析工具。",
    },
  ]),
});
