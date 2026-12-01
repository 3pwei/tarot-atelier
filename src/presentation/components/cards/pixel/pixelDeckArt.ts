import type { TarotCardKey } from "@/domain/deck/tarotCards";
import type { TarotRank, TarotSuit } from "@/domain/deck/types";
import { drawPixelBack } from "@/presentation/components/cards/pixel/pixelBack";
import {
  pixelPaths,
  type PixelImage,
} from "@/presentation/components/cards/pixel/pixelCanvas";
import {
  blankFace,
  onStage,
} from "@/presentation/components/cards/pixel/pixelFigures";
import { romanNumeral } from "@/presentation/components/cards/pixel/pixelFont";
import { MAJOR_SCENES } from "@/presentation/components/cards/pixel/pixelMajors";
import {
  drawMinor,
  RANK_LABELS,
} from "@/presentation/components/cards/pixel/pixelMinors";
import { PALETTE_BY_TONE } from "@/presentation/components/cards/pixel/pixelTones";

const MAJOR_KEY = /^major\.(\d{2})$/u;

function drawFace(key: TarotCardKey): PixelImage | undefined {
  const major = MAJOR_KEY.exec(key);
  if (major) {
    const numeral = Number(major[1]);
    const scene = MAJOR_SCENES[numeral];
    if (!scene) return undefined;
    const card = blankFace(romanNumeral(numeral));
    onStage(card, scene);
    return card.toImage();
  }
  const [suit, rank] = key.split(".") as [TarotSuit, TarotRank];
  const label = RANK_LABELS[rank];
  if (!label) return undefined;
  const card = blankFace(label);
  onStage(card, (stage) => drawMinor(stage, suit, rank));
  return card.toImage();
}

/**
 * The pictures are pure functions of the card, so each is drawn once per
 * page and shared by every place that shows it.
 */
const faces = new Map<TarotCardKey, PixelImage | undefined>();
let back: PixelImage | undefined;

export function pixelFace(key: TarotCardKey): PixelImage | undefined {
  if (!faces.has(key)) faces.set(key, drawFace(key));
  return faces.get(key);
}

export function pixelBack(): PixelImage {
  back ??= drawPixelBack();
  return back;
}

/** The SVG for a picture: one path per tone, sharp at any size. */
export function pixelSvgMarkup(image: PixelImage): string {
  const paths = [...pixelPaths(image)]
    .map(
      ([tone, path]) =>
        `<path fill="${PALETTE_BY_TONE[tone] ?? PALETTE_BY_TONE[0]}" d="${path}"/>`,
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${image.width} ${image.height}" shape-rendering="crispEdges">${paths}</svg>`;
}

let backImageUrl: string | undefined;

/**
 * The back as an image URL. The many cards of the whirl and the wheel share
 * one decoded image instead of each drawing its own SVG.
 */
export function pixelBackImageUrl(): string {
  backImageUrl ??= `data:image/svg+xml,${encodeURIComponent(pixelSvgMarkup(pixelBack()))}`;
  return backImageUrl;
}
