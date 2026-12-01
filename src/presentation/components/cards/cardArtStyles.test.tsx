import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CARD_BACK } from "@/domain/deck/builtinDecks";
import {
  backArtOf,
  CardBackArt,
} from "@/presentation/components/cards/CardBackArt";
import { cardArtStyleOf } from "@/presentation/components/cards/cardArtStyles";
import { ProceduralBack } from "@/presentation/components/cards/ProceduralBack";

describe("cardArtStyleOf", () => {
  it("finds the style a procedural artwork names", () => {
    expect(cardArtStyleOf(CARD_BACK)?.Back).toBe(ProceduralBack);
    expect(cardArtStyleOf("procedural://atelier/major/00")?.faceStock).toBe(
      "kraft",
    );
  });

  it("finds the pixel deck's style, whose faces need no kraft paper", () => {
    const pixel = cardArtStyleOf("procedural://pixel/major/00");
    expect(pixel?.faceStock).toBe("plain");
    expect(backArtOf("procedural://pixel/back/compass").imageUrl).toMatch(
      /^data:image\/svg\+xml,/u,
    );
  });

  it("has no style for an image or an unknown style", () => {
    expect(cardArtStyleOf("https://example.com/fool.webp")).toBeUndefined();
    expect(cardArtStyleOf("procedural://nowhere/back")).toBeUndefined();
    expect(cardArtStyleOf("procedural://toString/back")).toBeUndefined();
  });
});

describe("a deck's back on the table", () => {
  it("shows the pre-rendered image when the deck has one", () => {
    const { container } = render(
      <CardBackArt
        back={backArtOf(CARD_BACK, "/backs/eclipse.webp")}
        className="pack-back"
      />,
    );
    expect(container.querySelector("img.pack-back")).toHaveAttribute(
      "src",
      "/backs/eclipse.webp",
    );
  });

  it("draws the deck's art style when it has no image", () => {
    const { container } = render(
      <CardBackArt back={backArtOf(CARD_BACK)} className="pack-back" />,
    );
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("shows a plain face-down card for a back it cannot draw", () => {
    const { container } = render(
      <CardBackArt
        back={backArtOf("procedural://nowhere/back")}
        className="pack-back"
      />,
    );
    expect(container.querySelector(".card-back-art__unknown")).not.toBeNull();
  });
});
