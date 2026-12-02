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

export interface MarkPoint {
  readonly x: number;
  readonly y: number;
}

/** A step of the trace: a line to `to`, or a curve bent towards `control`. */
interface MarkStep {
  readonly to: MarkPoint;
  readonly control?: MarkPoint;
}

const at = (x: number, y: number): MarkPoint => ({ x, y });

/** The M with the paper plane cut out of it, from its first point round. */
const OUTLINE_STEPS: readonly MarkStep[] = [
  { to: at(425, 398) },
  { control: at(425, 362), to: at(462, 364) },
  { to: at(640, 482) },
  { to: at(790, 363) },
  { control: at(828, 362), to: at(828, 400) },
  { to: at(828, 622) },
  { control: at(828, 658), to: at(792, 658) },
  { to: at(712, 658) },
  { to: at(740, 470) },
  { to: at(585, 557) },
  { to: at(520, 505) },
  { to: at(520, 640) },
  { control: at(520, 658), to: at(502, 658) },
  { to: at(443, 658) },
  { control: at(425, 658), to: at(425, 640) },
];

/** The paper plane's inner fold. */
const FOLD_STEPS: readonly MarkStep[] = [
  { to: at(625, 588) },
  { to: at(665, 575) },
  { to: at(683, 635) },
];

function toUnit({ x, y }: MarkPoint): MarkPoint {
  return {
    x: (x - TRACE.left) / TRACE.width,
    y: (y - TRACE.top) / TRACE.width,
  };
}

function svgPoint(point: MarkPoint): string {
  const unit = toUnit(point);
  return `${unit.x.toFixed(4)} ${unit.y.toFixed(4)}`;
}

function svgPath(steps: readonly MarkStep[]): string {
  const commands = steps.map((step, index) => {
    if (index === 0) return `M${svgPoint(step.to)}`;
    return step.control
      ? `Q${svgPoint(step.control)} ${svgPoint(step.to)}`
      : `L${svgPoint(step.to)}`;
  });
  return [...commands, "Z"].join(" ");
}

/** The M with the paper plane cut out of it, in a unit-wide box. */
export const BRAND_MARK_OUTLINE = svgPath(OUTLINE_STEPS);

/** The paper plane's inner fold, in the same unit-wide box. */
export const BRAND_MARK_FOLD = svgPath(FOLD_STEPS);

/** Points along a quadratic curve, excluding its start. */
function curvePoints(
  from: MarkPoint,
  control: MarkPoint,
  to: MarkPoint,
  pieces: number,
): MarkPoint[] {
  return Array.from({ length: pieces }, (_, index) => {
    const t = (index + 1) / pieces;
    const u = 1 - t;
    return {
      x: u * u * from.x + 2 * u * t * control.x + t * t * to.x,
      y: u * u * from.y + 2 * u * t * control.y + t * t * to.y,
    };
  });
}

function polygonOf(
  steps: readonly MarkStep[],
  piecesPerCurve: number,
): MarkPoint[] {
  const points: MarkPoint[] = [];
  steps.forEach((step) => {
    const from = points.at(-1);
    if (step.control && from) {
      points.push(
        ...curvePoints(
          from,
          toUnit(step.control),
          toUnit(step.to),
          piecesPerCurve,
        ),
      );
    } else {
      points.push(toUnit(step.to));
    }
  });
  return points;
}

/**
 * The mark as polygons in the unit box, its curves cut into straight pieces:
 * the outline, and the fold drawn over it. For drawings made of pixels.
 */
export function brandMarkPolygons(piecesPerCurve: number): {
  readonly outline: readonly MarkPoint[];
  readonly fold: readonly MarkPoint[];
} {
  return {
    outline: polygonOf(OUTLINE_STEPS, piecesPerCurve),
    fold: polygonOf(FOLD_STEPS, piecesPerCurve),
  };
}
