/**
 * The milespapa brand mark: an "M" whose valley holds a folded paper plane.
 * Traced from the owner's logo and stored in a unit box one wide, so any
 * drawing can scale it. The plane is a hole in the M, so it shows whatever
 * lies beneath; its small fold is drawn as a separate shape.
 */

/** The mark's height over its width. */
export const BRAND_MARK_ASPECT = 296 / 403;

/** The traced outline, in the logo's own pixel grid, before scaling. */
const TRACE = Object.freeze({
  left: 425,
  top: 362,
  width: 403,
});

function point(x: number, y: number): string {
  const ux = (x - TRACE.left) / TRACE.width;
  const uy = (y - TRACE.top) / TRACE.width;
  return `${ux.toFixed(4)} ${uy.toFixed(4)}`;
}

/** The M with the paper plane cut out of it, in a unit-wide box. */
export const BRAND_MARK_OUTLINE = [
  `M${point(425, 398)}`,
  `Q${point(425, 362)} ${point(462, 364)}`,
  `L${point(640, 482)}`,
  `L${point(790, 363)}`,
  `Q${point(828, 362)} ${point(828, 400)}`,
  `L${point(828, 622)}`,
  `Q${point(828, 658)} ${point(792, 658)}`,
  `L${point(712, 658)}`,
  `L${point(740, 470)}`,
  `L${point(585, 557)}`,
  `L${point(520, 505)}`,
  `L${point(520, 640)}`,
  `Q${point(520, 658)} ${point(502, 658)}`,
  `L${point(443, 658)}`,
  `Q${point(425, 658)} ${point(425, 640)}`,
  "Z",
].join(" ");

/** The paper plane's inner fold, in the same unit-wide box. */
export const BRAND_MARK_FOLD = [
  `M${point(625, 588)}`,
  `L${point(665, 575)}`,
  `L${point(683, 635)}`,
  "Z",
].join(" ");
