import { tarotCardKey } from "@/domain/deck/tarotCards";
import { BURNABLE_BACK_ATTRIBUTES } from "@/presentation/components/cards/burnableBack";
import type {
  CardBackProps,
  CardFaceProps,
} from "@/presentation/components/cards/cardArtStyles";
import {
  pixelPaths,
  type PixelImage,
} from "@/presentation/components/cards/pixel/pixelCanvas";
import {
  pixelBack,
  pixelFace,
} from "@/presentation/components/cards/pixel/pixelDeckArt";
import { PALETTE_BY_TONE } from "@/presentation/components/cards/pixel/pixelTones";

function PixelPicture({
  image,
  label,
  side,
}: {
  readonly image: PixelImage;
  readonly label: string;
  readonly side: "face" | "back";
}) {
  return (
    <svg
      className="pixel-card"
      viewBox={`0 0 ${image.width} ${image.height}`}
      shapeRendering="crispEdges"
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      {...(side === "back" ? BURNABLE_BACK_ATTRIBUTES : {})}
    >
      {[...pixelPaths(image)].map(([tone, path]) => (
        <path key={tone} fill={PALETTE_BY_TONE[tone]} d={path} />
      ))}
    </svg>
  );
}

export function PixelBack({ label = "星芒羅盤牌背" }: CardBackProps) {
  return <PixelPicture image={pixelBack()} label={label} side="back" />;
}

export function PixelFace({ card }: CardFaceProps) {
  const key = tarotCardKey(card);
  const image = key ? pixelFace(key) : undefined;
  if (!image) return null;
  return (
    <PixelPicture image={image} label={`${card.name.zhHant}牌面`} side="face" />
  );
}
