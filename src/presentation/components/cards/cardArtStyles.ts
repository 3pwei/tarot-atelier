import type { ComponentType } from "react";
import type { CardDefinition } from "@/domain/deck/types";
import { ProceduralBack } from "@/presentation/components/cards/ProceduralBack";
import { ProceduralFace } from "@/presentation/components/cards/ProceduralFace";
import {
  PixelBack,
  PixelFace,
} from "@/presentation/components/cards/pixel/PixelCard";
import { pixelBackImageUrl } from "@/presentation/components/cards/pixel/pixelDeckArt";

/** What a card's face is printed on; the card's frame takes its colour. */
export type FaceStock = "kraft" | "plain";

/**
 * A style's `Back` draws one SVG marked with `BURNABLE_BACK_ATTRIBUTES`, so
 * the burn reveal can set it alight.
 */
export interface CardBackProps {
  /** Read aloud for a back shown on its own; empty when it is decoration. */
  readonly label?: string;
}

export interface CardFaceProps {
  readonly card: CardDefinition;
  readonly compact: boolean;
}

/** How one deck's cards are drawn in code: its back, its faces and their stock. */
export interface CardArtStyle {
  readonly Back: ComponentType<CardBackProps>;
  readonly Face: ComponentType<CardFaceProps>;
  readonly faceStock: FaceStock;
  /**
   * The back as one image, for the many face-down cards on the table. Styles
   * without one draw the back on every card, or use a pre-rendered image.
   */
  readonly backImageUrl?: () => string;
}

const PROCEDURAL_SCHEME = "procedural://";

/**
 * Every art style drawn in code, by the first segment of its artwork URIs
 * (`procedural://<style>/…`). A new style is one entry here; the cards, the
 * pack, the whirl and the wheel all find it from the deck's artwork.
 */
const CARD_ART_STYLES: Readonly<Record<string, CardArtStyle>> = Object.freeze({
  atelier: {
    Back: ProceduralBack,
    Face: ProceduralFace,
    faceStock: "kraft",
  },
  pixel: {
    Back: PixelBack,
    Face: PixelFace,
    faceStock: "plain",
    backImageUrl: pixelBackImageUrl,
  },
});

/** Every style drawn in code, for checks that each keeps the contract above. */
export function allCardArtStyles(): readonly CardArtStyle[] {
  return Object.values(CARD_ART_STYLES);
}

/** The style an artwork URI is drawn in, or `undefined` for an image or an unknown style. */
export function cardArtStyleOf(asset: string): CardArtStyle | undefined {
  if (!asset.startsWith(PROCEDURAL_SCHEME)) return undefined;
  const [styleId = ""] = asset.slice(PROCEDURAL_SCHEME.length).split("/");
  return Object.hasOwn(CARD_ART_STYLES, styleId)
    ? CARD_ART_STYLES[styleId]
    : undefined;
}
