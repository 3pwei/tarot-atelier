import { parseDeckManifest } from "@/domain/deck/deckManifestParser";
import {
  DECK_SCHEMA_VERSION,
  type CardDefinition,
  type DeckManifest,
  type TarotRank,
  type TarotSuit,
} from "@/domain/deck/types";
import {
  majorCardKey,
  minorCardKey,
  type TarotArt,
} from "@/domain/deck/tarotCards";

/** The procedural celestial back shared by every built-in deck. */
export const CARD_BACK = "procedural://atelier/back/celestial";

/** The deck the spread table deals from and the reading content is written for. */
export const STANDARD_DECK_ID = "atelier-standard-tarot";

interface MajorSeed {
  readonly zhHant: string;
  readonly en: string;
  readonly symbol: string;
  readonly keywords: readonly [string, string];
  readonly upright: string;
  readonly reversed: string;
  /** The same keywords and meanings, written for English readers. */
  readonly english: {
    readonly keywords: readonly [string, string];
    readonly upright: string;
    readonly reversed: string;
  };
}

const majorSeeds: readonly MajorSeed[] = [
  {
    zhHant: "愚者",
    en: "The Fool",
    symbol: "✦",
    keywords: ["啟程", "信任"],
    upright: "帶著好奇踏出第一步，讓經驗在路上塑造方向。",
    reversed: "衝動或過度遲疑遮住了起點，先確認風險再前行。",
    english: {
      keywords: ["Beginnings", "Trust"],
      upright:
        "Step out with curiosity, and let experience shape your direction along the way.",
      reversed:
        "Haste or hesitation is clouding the start. Weigh the risks before you move on.",
    },
  },
  {
    zhHant: "魔術師",
    en: "The Magician",
    symbol: "∞",
    keywords: ["創造", "聚焦"],
    upright: "資源已在手邊，把意圖收束成一個能開始的行動。",
    reversed: "能力分散或表達失真，重新對齊承諾與實際作為。",
    english: {
      keywords: ["Creation", "Focus"],
      upright:
        "What you need is already at hand. Gather your intent into one action you can begin.",
      reversed:
        "Your gifts are scattered or misused. Bring what you promise back in line with what you do.",
    },
  },
  {
    zhHant: "女祭司",
    en: "The High Priestess",
    symbol: "☾",
    keywords: ["直覺", "靜觀"],
    upright: "答案尚在沉澱，留一段安靜讓細微訊號浮現。",
    reversed: "內在聲音被雜訊蓋過，暫停追問外界的肯定。",
    english: {
      keywords: ["Intuition", "Stillness"],
      upright:
        "The answer is still settling. Leave a quiet space for subtle signs to surface.",
      reversed:
        "Your inner voice is lost in the noise. Stop seeking approval from outside for a while.",
    },
  },
  {
    zhHant: "皇后",
    en: "The Empress",
    symbol: "❀",
    keywords: ["滋養", "豐盛"],
    upright: "以耐心照料正在成長的人事物，豐盛來自持續投入。",
    reversed: "付出失去界線或創意乾涸，也要把照顧留給自己。",
    english: {
      keywords: ["Nurture", "Abundance"],
      upright:
        "Tend patiently to what is growing. Abundance comes from steady care.",
      reversed:
        "Giving has lost its limits, or creativity has run dry. Keep some of that care for yourself.",
    },
  },
  {
    zhHant: "皇帝",
    en: "The Emperor",
    symbol: "♜",
    keywords: ["秩序", "責任"],
    upright: "建立清楚邊界與可依循的結構，穩定承擔決定。",
    reversed: "控制取代了領導，檢視規則是否仍服務真正目的。",
    english: {
      keywords: ["Order", "Responsibility"],
      upright:
        "Set clear boundaries and a structure others can rely on, and stand by your decisions.",
      reversed:
        "Control has taken the place of leadership. Ask whether the rules still serve their purpose.",
    },
  },
  {
    zhHant: "教皇",
    en: "The Hierophant",
    symbol: "⚜",
    keywords: ["傳承", "學習"],
    upright: "從可靠傳統與師長經驗中取材，再形成自己的理解。",
    reversed: "既有規範限制了思考，允許自己提出不同的問題。",
    english: {
      keywords: ["Tradition", "Learning"],
      upright:
        "Draw on trusted traditions and the experience of teachers, then form your own understanding.",
      reversed:
        "Old rules are limiting your thinking. Give yourself room to ask different questions.",
    },
  },
  {
    zhHant: "戀人",
    en: "The Lovers",
    symbol: "♡",
    keywords: ["選擇", "連結"],
    upright: "真誠選擇與價值一致的關係，讓承諾建立在理解上。",
    reversed: "期待與價值錯位，先說清楚彼此真正重視的事。",
    english: {
      keywords: ["Choice", "Connection"],
      upright:
        "Choose sincerely, in line with what you value, and let commitment rest on understanding.",
      reversed:
        "Expectations and values are out of step. Say clearly what each of you truly cares about.",
    },
  },
  {
    zhHant: "戰車",
    en: "The Chariot",
    symbol: "➶",
    keywords: ["意志", "前進"],
    upright: "整合互相拉扯的力量，把節奏掌握在自己手中。",
    reversed: "用力過猛或方向分裂，減速比盲目推進更有效。",
    english: {
      keywords: ["Willpower", "Momentum"],
      upright:
        "Bring opposing forces together and keep the pace in your own hands.",
      reversed:
        "Too much force, or a divided course. Slowing down will do more than pushing blindly.",
    },
  },
  {
    zhHant: "力量",
    en: "Strength",
    symbol: "♌",
    keywords: ["勇氣", "溫柔"],
    upright: "用穩定而溫柔的勇氣接住本能，不必靠壓制證明強大。",
    reversed: "自我懷疑消耗了力量，先承認脆弱再恢復信心。",
    english: {
      keywords: ["Courage", "Gentleness"],
      upright:
        "Meet your instincts with steady, gentle courage. Strength does not need to be proven by force.",
      reversed:
        "Self-doubt is draining your strength. Admit what feels fragile, and confidence can return.",
    },
  },
  {
    zhHant: "隱者",
    en: "The Hermit",
    symbol: "◇",
    keywords: ["獨處", "尋索"],
    upright: "暫離喧鬧整理經驗，讓內在標準重新照亮下一步。",
    reversed: "獨處逐漸變成隔絕，適時讓可信任的人靠近。",
    english: {
      keywords: ["Solitude", "Seeking"],
      upright:
        "Step away from the noise to sort through what you have lived, and let your own standards light the next step.",
      reversed:
        "Solitude is turning into isolation. Let someone you trust come closer.",
    },
  },
  {
    zhHant: "命運之輪",
    en: "Wheel of Fortune",
    symbol: "◉",
    keywords: ["循環", "轉機"],
    upright: "局勢正在轉動，辨認週期並把握可回應的時刻。",
    reversed: "抗拒變化使卡點延長，調整期待以找回主動空間。",
    english: {
      keywords: ["Cycles", "Turning point"],
      upright:
        "The situation is turning. Read the cycle and seize the moment you can act on.",
      reversed:
        "Resisting change keeps you stuck. Adjust your expectations to win back room to move.",
    },
  },
  {
    zhHant: "正義",
    en: "Justice",
    symbol: "⚖",
    keywords: ["衡量", "誠實"],
    upright: "以事實與一致標準做判斷，也承擔選擇帶來的結果。",
    reversed: "偏見或逃避責任扭曲了衡量，需要補回被忽略的證據。",
    english: {
      keywords: ["Weighing", "Honesty"],
      upright:
        "Judge by the facts and one fair standard, and own the consequences of your choice.",
      reversed:
        "Bias or avoided responsibility has tipped the scales. Bring back the evidence that was ignored.",
    },
  },
  {
    zhHant: "倒吊人",
    en: "The Hanged Man",
    symbol: "▽",
    keywords: ["懸停", "轉念"],
    upright: "暫停控制，換一個角度看見原本被遮住的可能。",
    reversed: "等待失去意義，確認犧牲是否只是拖延決定。",
    english: {
      keywords: ["Pause", "New perspective"],
      upright:
        "Let go of control for a while, and a new angle will show what was hidden.",
      reversed:
        "The waiting has lost its meaning. Ask whether this sacrifice is only putting off a decision.",
    },
  },
  {
    zhHant: "死神",
    en: "Death",
    symbol: "✣",
    keywords: ["結束", "蛻變"],
    upright: "讓已完成的篇章離開，空出的地方才能承接新形態。",
    reversed: "緊抓熟悉事物延緩轉換，為告別設定清楚界線。",
    english: {
      keywords: ["Endings", "Transformation"],
      upright:
        "Let a finished chapter go. Only the space it leaves can hold something new.",
      reversed:
        "Holding on to the familiar delays the change. Set a clear limit for your goodbye.",
    },
  },
  {
    zhHant: "節制",
    en: "Temperance",
    symbol: "⚗",
    keywords: ["調和", "節奏"],
    upright: "把不同元素耐心調和，以可持續的速度前進。",
    reversed: "失衡與急躁放大摩擦，先修正日常節奏再談突破。",
    english: {
      keywords: ["Balance", "Pace"],
      upright:
        "Blend different elements with patience, and move at a pace you can sustain.",
      reversed:
        "Imbalance and haste are adding friction. Mend your daily rhythm before reaching for a breakthrough.",
    },
  },
  {
    zhHant: "惡魔",
    en: "The Devil",
    symbol: "⛓",
    keywords: ["束縛", "慾望"],
    upright: "看見慾望與依附如何運作，命名束縛就是鬆動的開始。",
    reversed: "已察覺限制並準備抽身，別低估舊習慣的回拉。",
    english: {
      keywords: ["Bondage", "Desire"],
      upright:
        "See how desire and attachment work on you. Naming the chain is how it begins to loosen.",
      reversed:
        "You have seen the limits and are ready to leave, but don't underestimate the pull of old habits.",
    },
  },
  {
    zhHant: "高塔",
    en: "The Tower",
    symbol: "ϟ",
    keywords: ["震盪", "揭露"],
    upright: "突然的真相拆除不穩結構，混亂也帶來重新建造的空間。",
    reversed: "害怕震動而延後必要改變，小幅拆解可減少日後衝擊。",
    english: {
      keywords: ["Upheaval", "Revelation"],
      upright:
        "A sudden truth brings down what was unstable. The chaos also clears ground to build again.",
      reversed:
        "Fear of the shake-up is delaying a needed change. Taking things apart a little at a time softens the blow.",
    },
  },
  {
    zhHant: "星星",
    en: "The Star",
    symbol: "✧",
    keywords: ["希望", "修復"],
    upright: "在經歷震盪後重新相信未來，以微小行動恢復流動。",
    reversed: "希望暫時黯淡，先照顧耗竭而不必強迫自己樂觀。",
    english: {
      keywords: ["Hope", "Healing"],
      upright:
        "After the upheaval, trust the future again, and let small steps get things flowing.",
      reversed:
        "Hope has dimmed for now. Care for your exhaustion first; there is no need to force yourself to be cheerful.",
    },
  },
  {
    zhHant: "月亮",
    en: "The Moon",
    symbol: "☽",
    keywords: ["朦朧", "潛意識"],
    upright: "資訊仍不完整，尊重感受但別急著把猜測當作事實。",
    reversed: "迷霧開始散去，逐一核對曾被恐懼放大的想像。",
    english: {
      keywords: ["Uncertainty", "The unconscious"],
      upright:
        "The picture is still incomplete. Respect your feelings, but don't take guesses for facts.",
      reversed:
        "The fog is lifting. Check, one by one, the fears that made things seem bigger.",
    },
  },
  {
    zhHant: "太陽",
    en: "The Sun",
    symbol: "☼",
    keywords: ["明朗", "活力"],
    upright: "坦率與活力照亮局面，讓成果被看見也分享喜悅。",
    reversed: "光芒被疲憊或過高期待遮住，簡單的快樂仍值得承認。",
    english: {
      keywords: ["Clarity", "Vitality"],
      upright:
        "Openness and energy light up the situation. Let your achievements be seen, and share the joy.",
      reversed:
        "Tiredness or high expectations are hiding the light. Simple happiness is still worth noticing.",
    },
  },
  {
    zhHant: "審判",
    en: "Judgement",
    symbol: "♩",
    keywords: ["召喚", "回顧"],
    upright: "回顧過去並回應真正的召喚，用新理解做出成熟決定。",
    reversed: "自責或否認妨礙更新，把評判改寫成可採取的修正。",
    english: {
      keywords: ["Calling", "Reflection"],
      upright:
        "Look back, answer your true calling, and make a mature choice with what you now understand.",
      reversed:
        "Self-blame or denial is blocking renewal. Turn judgement into a correction you can make.",
    },
  },
  {
    zhHant: "世界",
    en: "The World",
    symbol: "◎",
    keywords: ["完成", "整合"],
    upright: "一段旅程完整收束，帶著整合後的能力走向新循環。",
    reversed: "最後一步尚未落地，找出未完成的承諾並好好收尾。",
    english: {
      keywords: ["Completion", "Integration"],
      upright:
        "A journey comes to its full close. Carry what you have gathered into a new cycle.",
      reversed:
        "The last step has not landed yet. Find the unfinished promise and bring it to a proper close.",
    },
  },
] as const;

const suitSeeds: Readonly<
  Record<
    TarotSuit,
    {
      readonly zhHant: string;
      readonly en: string;
      readonly symbol: string;
      readonly focus: string;
      readonly shadow: string;
      readonly focusEnglish: string;
      readonly shadowEnglish: string;
    }
  >
> = {
  wands: {
    zhHant: "權杖",
    en: "Wands",
    symbol: "♣",
    focus: "行動與創造力",
    shadow: "急躁與能量失焦",
    focusEnglish: "action and creativity",
    shadowEnglish: "haste and scattered energy",
  },
  cups: {
    zhHant: "聖杯",
    en: "Cups",
    symbol: "♥",
    focus: "情感與關係流動",
    shadow: "情緒淹沒與逃避",
    focusEnglish: "feelings and the flow of relationships",
    shadowEnglish: "being swept up in feelings or running from them",
  },
  swords: {
    zhHant: "寶劍",
    en: "Swords",
    symbol: "♠",
    focus: "思考與清楚溝通",
    shadow: "焦慮與過度分析",
    focusEnglish: "clear thinking and communication",
    shadowEnglish: "anxiety and overthinking",
  },
  pentacles: {
    zhHant: "錢幣",
    en: "Pentacles",
    symbol: "◆",
    focus: "資源與現實累積",
    shadow: "匱乏感與僵固執著",
    focusEnglish: "resources and practical growth",
    shadowEnglish: "a sense of lack and rigid attachment",
  },
};

const rankSeeds: Readonly<
  Record<
    TarotRank,
    {
      readonly zhHant: string;
      readonly en: string;
      readonly theme: string;
      readonly guidance: string;
      readonly themeEnglish: string;
      readonly guidanceEnglish: string;
    }
  >
> = {
  ace: {
    zhHant: "一",
    en: "Ace",
    theme: "萌芽",
    guidance: "先保護最純粹的起心動念",
    themeEnglish: "new beginnings",
    guidanceEnglish: "protect the purest form of your first intention",
  },
  two: {
    zhHant: "二",
    en: "Two",
    theme: "選擇",
    guidance: "比較方向後做出有意識的取捨",
    themeEnglish: "choice",
    guidanceEnglish: "weigh the directions, then make a conscious trade-off",
  },
  three: {
    zhHant: "三",
    en: "Three",
    theme: "展開",
    guidance: "讓初步成果與他人或環境連結",
    themeEnglish: "expansion",
    guidanceEnglish:
      "connect your first results with other people and the world around you",
  },
  four: {
    zhHant: "四",
    en: "Four",
    theme: "穩定",
    guidance: "在安全感與停滯之間找出界線",
    themeEnglish: "stability",
    guidanceEnglish: "find the line between feeling secure and standing still",
  },
  five: {
    zhHant: "五",
    en: "Five",
    theme: "摩擦",
    guidance: "把衝突當成需要重新調整的訊號",
    themeEnglish: "friction",
    guidanceEnglish: "treat conflict as a sign that something needs adjusting",
  },
  six: {
    zhHant: "六",
    en: "Six",
    theme: "回應",
    guidance: "接住變化並恢復較有餘裕的流動",
    themeEnglish: "response",
    guidanceEnglish: "meet the change and let things flow more easily again",
  },
  seven: {
    zhHant: "七",
    en: "Seven",
    theme: "考驗",
    guidance: "辨識雜訊，守住真正重要的選擇",
    themeEnglish: "testing",
    guidanceEnglish:
      "sort out the noise and hold on to the choices that truly matter",
  },
  eight: {
    zhHant: "八",
    en: "Eight",
    theme: "推進",
    guidance: "讓重複練習形成清楚而有效的動能",
    themeEnglish: "progress",
    guidanceEnglish: "let steady practice build clear, effective momentum",
  },
  nine: {
    zhHant: "九",
    en: "Nine",
    theme: "成熟",
    guidance: "承認累積成果，也照顧最後一段疲憊",
    themeEnglish: "maturity",
    guidanceEnglish:
      "acknowledge what you have built, and tend to the tiredness of the final stretch",
  },
  ten: {
    zhHant: "十",
    en: "Ten",
    theme: "完成",
    guidance: "整理一個循環的收穫與負擔",
    themeEnglish: "completion",
    guidanceEnglish:
      "take stock of what a full cycle has given you, and what it has cost",
  },
  page: {
    zhHant: "侍者",
    en: "Page",
    theme: "訊息",
    guidance: "用初學者的眼光接收新線索",
    themeEnglish: "messages",
    guidanceEnglish: "take in new clues with a beginner's eyes",
  },
  knight: {
    zhHant: "騎士",
    en: "Knight",
    theme: "追尋",
    guidance: "讓熱情有方向，也為速度保留煞車",
    themeEnglish: "pursuit",
    guidanceEnglish:
      "give your passion a direction, and keep a brake for your speed",
  },
  queen: {
    zhHant: "皇后",
    en: "Queen",
    theme: "內化",
    guidance: "以成熟感受承接並滋養局面",
    themeEnglish: "deepening",
    guidanceEnglish: "hold and nurture the situation with mature feeling",
  },
  king: {
    zhHant: "國王",
    en: "King",
    theme: "掌握",
    guidance: "以責任與長期眼光運用影響力",
    themeEnglish: "command",
    guidanceEnglish: "use your influence with responsibility and a long view",
  },
};

const rankOrder: readonly TarotRank[] = [
  "ace",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "page",
  "knight",
  "queen",
  "king",
];

const suitOrder: readonly TarotSuit[] = [
  "wands",
  "cups",
  "swords",
  "pentacles",
];

/** A minor card's English text, from its suit and rank. */
function minorEnglish(
  suit: (typeof suitSeeds)[TarotSuit],
  rank: (typeof rankSeeds)[TarotRank],
): CardDefinition["english"] {
  const name = `${rank.en} of ${suit.en}`;
  return {
    keywords: [capitalise(rank.themeEnglish), capitalise(suit.focusEnglish)],
    uprightMeaning: `The ${name} brings a lesson in ${rank.themeEnglish}: ${rank.guidanceEnglish}, and bring ${suit.focusEnglish} back into the present.`,
    reversedMeaning: `Reversed, the ${name} warns that ${suit.shadowEnglish} is clouding its lesson in ${rank.themeEnglish}. Ease the strain first, then decide your next step.`,
  };
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function majorCards(cardIdPrefix: string, art: TarotArt): CardDefinition[] {
  return majorSeeds.map((seed, index) => {
    const key = majorCardKey(index);
    return {
      id: `${cardIdPrefix}.${key}`,
      name: { zhHant: seed.zhHant, en: seed.en },
      artwork: { face: art.face(key), back: art.back },
      keywords: seed.keywords,
      uprightMeaning: seed.upright,
      reversedMeaning: seed.reversed,
      english: {
        keywords: seed.english.keywords,
        uprightMeaning: seed.english.upright,
        reversedMeaning: seed.english.reversed,
      },
      category: "major",
      sequence: index,
      metadata: { numeral: index, symbol: seed.symbol },
    };
  });
}

function minorCards(cardIdPrefix: string, art: TarotArt): CardDefinition[] {
  return suitOrder.flatMap((suit, suitIndex) => {
    const suitSeed = suitSeeds[suit];
    return rankOrder.map((rank, rankIndex) => {
      const rankSeed = rankSeeds[rank];
      const key = minorCardKey(suit, rank);
      return {
        id: `${cardIdPrefix}.${key}`,
        name: {
          zhHant: `${suitSeed.zhHant}${rankSeed.zhHant}`,
          en: `${rankSeed.en} of ${suitSeed.en}`,
        },
        artwork: { face: art.face(key), back: art.back },
        keywords: [rankSeed.theme, suitSeed.focus],
        uprightMeaning: `${suitSeed.zhHant}${rankSeed.zhHant}帶來「${rankSeed.theme}」的課題：${rankSeed.guidance}，並把${suitSeed.focus}帶回當下。`,
        reversedMeaning: `${suitSeed.zhHant}${rankSeed.zhHant}逆位提醒${suitSeed.shadow}正在干擾「${rankSeed.theme}」；先降低耗損，再決定下一步。`,
        english: minorEnglish(suitSeed, rankSeed),
        category: "minor" as const,
        sequence: 22 + suitIndex * rankOrder.length + rankIndex,
        suit,
        rank,
        metadata: { symbol: suitSeed.symbol },
      };
    });
  });
}

/** Who a tarot deck is, apart from its 78 cards. */
export interface TarotDeckIdentity {
  readonly id: string;
  /** Card ids are `<cardIdPrefix>.<tarot key>`; kept stable once shipped. */
  readonly cardIdPrefix: string;
  readonly name: DeckManifest["name"];
  readonly artist: string;
  readonly license: string;
  readonly metadata?: DeckManifest["metadata"];
}

/**
 * A full 78-card tarot deck: the same cards and meanings for every deck,
 * drawn in `art`. A new tarot deck is a new identity and art, nothing more.
 */
export function buildTarotDeckManifest(
  identity: TarotDeckIdentity,
  art: TarotArt,
): DeckManifest {
  return {
    schemaVersion: DECK_SCHEMA_VERSION,
    id: identity.id,
    name: identity.name,
    artist: identity.artist,
    license: identity.license,
    cards: [
      ...majorCards(identity.cardIdPrefix, art),
      ...minorCards(identity.cardIdPrefix, art),
    ],
    supportsReversals: true,
    ...(identity.metadata ? { metadata: identity.metadata } : {}),
  };
}

export const atelierStandardManifest: DeckManifest = buildTarotDeckManifest(
  {
    id: STANDARD_DECK_ID,
    cardIdPrefix: "atelier-standard",
    name: { zhHant: "工坊標準塔羅", en: "Atelier Standard Tarot" },
    artist: "Tarot Atelier procedural art system",
    license: "Original project artwork; source-available with this repository",
    metadata: {
      artStatus:
        "Procedural frames and symbols; not a 78-card illustration set",
    },
  },
  {
    back: CARD_BACK,
    face: (key) => `procedural://atelier/${key.replace(".", "/")}`,
  },
);

/** The cute pixel-art deck: round characters on a macaron night sky. */
export const PIXEL_NIGHT_DECK_ID = "pixel-night-tarot";

export const pixelNightManifest: DeckManifest = buildTarotDeckManifest(
  {
    id: PIXEL_NIGHT_DECK_ID,
    cardIdPrefix: "pixel-night",
    name: { zhHant: "夜色像素塔羅", en: "Pixel Night Tarot" },
    artist: "Tarot Atelier pixel art system (drawn in code)",
    license: "Original project artwork; source-available with this repository",
  },
  {
    back: "procedural://pixel/back/compass",
    face: (key) => `procedural://pixel/${key.replace(".", "/")}`,
  },
);

export const pixelNightDeck = parseDeckManifest(pixelNightManifest);

export const atelierStandardDeck = parseDeckManifest(atelierStandardManifest);
