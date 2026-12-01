import type { ComponentType } from "react";
import {
  cardArtStyleOf,
  type CardBackProps,
} from "@/presentation/components/cards/cardArtStyles";

/**
 * A deck's back as the table shows it: a pre-rendered image when the deck
 * has one, which many cards can share cheaply, else its art style's drawing.
 */
export interface BackArt {
  readonly imageUrl?: string;
  readonly Drawing: ComponentType<CardBackProps>;
}

/** Shown when a back is neither an image nor a known style. */
function UnknownBack() {
  return <span className="card-back-art__unknown" aria-hidden="true" />;
}

export function backArtOf(asset: string, imageUrl?: string): BackArt {
  const style = cardArtStyleOf(asset);
  return {
    imageUrl: imageUrl ?? style?.backImageUrl?.(),
    Drawing: style?.Back ?? UnknownBack,
  };
}

/** One face-down card's back, as decoration: it is never read aloud. */
export function CardBackArt({
  back,
  className,
  decoding,
}: {
  readonly back: BackArt;
  /** The class of the image, which each place sizes its own way. */
  readonly className: string;
  readonly decoding?: "sync" | "async";
}) {
  if (back.imageUrl) {
    return (
      // A static export serves files as they are; next/image adds nothing.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className={className}
        src={back.imageUrl}
        alt=""
        draggable={false}
        decoding={decoding}
      />
    );
  }
  const { Drawing } = back;
  return <Drawing label="" />;
}
