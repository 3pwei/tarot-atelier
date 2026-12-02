/**
 * The burn reveal sets a card's back alight by drawing it into a canvas, so
 * it needs the back as one SVG. Every art style's back marks that SVG with
 * these attributes; a back without them is revealed with no flame.
 */
export const BURNABLE_BACK_ATTRIBUTES = Object.freeze({
  "data-card-back-svg": "",
});

/** The back's SVG inside a card, ready to burn, or `null` when it has none. */
export function findBurnableBack(card: ParentNode): SVGSVGElement | null {
  return card.querySelector<SVGSVGElement>("svg[data-card-back-svg]");
}
