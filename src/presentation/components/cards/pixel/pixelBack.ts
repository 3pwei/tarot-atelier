import {
  brandMarkPolygons,
  BRAND_MARK_ASPECT,
} from "@/presentation/components/cards/brandMark";
import {
  PixelCanvas,
  type PixelImage,
} from "@/presentation/components/cards/pixel/pixelCanvas";
import {
  heart,
  PIXEL_CARD,
  sparkle,
} from "@/presentation/components/cards/pixel/pixelFigures";
import { Tone } from "@/presentation/components/cards/pixel/pixelTones";

const { Ink, Dusk, Gold, Skin, Rose, Night, Cream, Mint } = Tone;

/** The brand mark is a few pixels wide here, so its curves need few pieces. */
const MARK_PIECES_PER_CURVE = 4;
const MARK_WIDTH = 9;

/** Specks of starlight on the back's upper half, in card coordinates. */
const SPECKS: readonly (readonly [number, number, number])[] = [
  [12, 14, Skin],
  [18, 9, Gold],
  [36, 12, Rose],
  [43, 20, Gold],
  [10, 24, Mint],
  [22, 20, Skin],
  [32, 6, Skin],
  [45, 9, Rose],
  [15, 31, Mint],
  [39, 32, Skin],
  [29, 15, Gold],
  [7, 36, Rose],
];

/**
 * The pixel deck's back: an eight-pointed compass star in two rings of
 * light, a crescent above it, starlight and the milespapa mark in the top
 * left corner. Only the upper half is drawn; the half turn completes it, so a
 * reversed card's back looks exactly the same.
 */
export function drawPixelBack(): PixelImage {
  const { width, height } = PIXEL_CARD;
  const cx = (width - 1) / 2;
  const cy = (height - 1) / 2;
  const back = new PixelCanvas(width, height, Ink);
  back.rect(4, 4, width - 8, height - 8, Night);
  back.frame(1, 1, width - 2, height - 2, Gold);
  back.frame(3, 3, width - 6, height - 6, Dusk);
  const mark = brandMarkPolygons(MARK_PIECES_PER_CURVE);
  back.polygons(
    [mark.outline, mark.fold],
    5,
    5,
    MARK_WIDTH,
    BRAND_MARK_ASPECT,
    Gold,
  );
  back.dot(3, 3, Cream);
  back.dot(width - 4, 3, Cream);
  for (const [x, y, tone] of SPECKS) back.dot(x, y, tone);
  back.ring(cx, cy, 17, Dusk);
  back.ring(cx, cy, 12, Rose, { every: 2 });
  back.triangle(cx, cy - 16, cx - 2.5, cy, cx + 2.5, cy, Gold);
  back.triangle(cx - 16, cy, cx, cy - 2.5, cx, cy + 2.5, Gold);
  back.triangle(cx + 16, cy, cx, cy - 2.5, cx, cy + 2.5, Gold);
  back.line(cx, cy, cx - 9, cy - 9, Mint);
  back.line(cx, cy, cx + 9, cy - 9, Mint);
  back.disc(cx, cy, 2, Cream);
  back.crescent(cx, 15, 3, 0, 1.5, Gold);
  sparkle(back, 12, 22, Cream);
  heart(back, 39, 26, Rose);
  back.completeHalfTurn();
  return back.toImage();
}
