import { BURNABLE_BACK_ATTRIBUTES } from "@/presentation/components/cards/burnableBack";
import type { ReactNode } from "react";
import { useSvgId } from "./CardFrame";
import {
  BRAND_MARK_ASPECT,
  BRAND_MARK_FOLD,
  BRAND_MARK_OUTLINE,
} from "./brandMark";
import { CARD_VIEWBOX, cardPalette as c } from "./cardPalette";
import {
  BACK_BORDER,
  BACK_CENTER,
  CORNER_FLOURISH,
  CORNER_MARK,
  CRESCENT,
  DOT_RING,
  ECLIPSE,
  LEAF_SPECK_COUNT,
  UPPER_STARS,
  coronaRays,
  crescentPath,
  fourPointStarPath,
  leafSpecks,
  ringDots,
} from "./eclipseBack";

const RAYS = coronaRays();
const DOTS = ringDots();
const SPECKS = leafSpecks(LEAF_SPECK_COUNT);
const CRESCENT_PATH = crescentPath();
const { width: W, height: H } = CARD_VIEWBOX;

/** Draws its children, then the same again turned upside down. */
function BothWays({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <g>{children}</g>
      <g transform={`rotate(180 ${BACK_CENTER.x} ${BACK_CENTER.y})`}>
        {children}
      </g>
    </>
  );
}

function UpperMotifs() {
  return (
    <>
      <path
        d={CRESCENT_PATH}
        transform={`translate(${CRESCENT.center.x} ${CRESCENT.center.y})`}
        fill={c.sumi}
        fillOpacity={0.9}
      />
      {UPPER_STARS.map((star) => (
        <path
          key={star.x}
          d={fourPointStarPath(star)}
          fill={c.sumi}
          fillOpacity={0.9}
        />
      ))}
    </>
  );
}

function CornerMark() {
  const { center, width } = CORNER_MARK;
  const height = width * BRAND_MARK_ASPECT;
  return (
    <g
      transform={`translate(${center.x - width / 2} ${center.y - height / 2}) scale(${width})`}
      fill={c.sumi}
      fillOpacity={0.85}
    >
      <path d={BRAND_MARK_OUTLINE} />
      <path d={BRAND_MARK_FOLD} />
    </g>
  );
}

function CornerFlourish() {
  const { corner, reach, dotRadius } = CORNER_FLOURISH;
  return (
    <g
      transform={`translate(${corner.x} ${corner.y}) scale(-1 1)`}
      fill="none"
      stroke={c.sumi}
      strokeOpacity={0.7}
      strokeLinecap="round"
    >
      <path d={`M0 ${reach} Q0 0 ${reach} 0`} strokeWidth={1.6} />
      <circle cx={6.5} cy={6.5} r={dotRadius} strokeWidth={1.6} />
    </g>
  );
}

/**
 * The card back: an eclipse in ink on gold leaf. See `eclipseBack.ts` for
 * its geometry; it reads the same whichever way up the card lies.
 */
export function ProceduralBack({
  label = "日蝕牌背",
}: Readonly<{ label?: string }>) {
  const leaf = useSvgId("leaf");
  const wash = useSvgId("wash");
  const edge = useSvgId("edge");
  const {
    outerInset,
    outerWidth,
    outerCorner,
    innerInset,
    innerWidth,
    innerCorner,
  } = BACK_BORDER;

  return (
    <svg
      className="procedural-svg procedural-svg--back"
      viewBox={`0 0 ${W} ${H}`}
      xmlns="http://www.w3.org/2000/svg"
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true })}
      {...BURNABLE_BACK_ATTRIBUTES}
    >
      <defs>
        <linearGradient id={leaf} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c.goldLeafLight} />
          <stop offset="0.5" stopColor={c.goldLeaf} />
          <stop offset="1" stopColor={c.goldLeafLight} />
        </linearGradient>
        <radialGradient id={wash} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={c.sumi} stopOpacity={0.22} />
          <stop offset="1" stopColor={c.sumi} stopOpacity={0} />
        </radialGradient>
        <clipPath id={edge}>
          <rect width={W} height={H} rx={12} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${edge})`}>
        <rect width={W} height={H} fill={`url(#${leaf})`} />
        <g fill={c.sumi} fillOpacity={0.09}>
          {SPECKS.map((speck, index) => (
            <circle
              key={index}
              cx={speck.x.toFixed(2)}
              cy={speck.y.toFixed(2)}
              r={0.7}
            />
          ))}
        </g>
        <circle
          cx={BACK_CENTER.x}
          cy={BACK_CENTER.y}
          r={ECLIPSE.washRadius}
          fill={`url(#${wash})`}
        />
        <g fill={c.sumi} fillOpacity={0.78}>
          {RAYS.map((ray, index) => (
            <polygon
              key={index}
              points={[ray.base[0], ray.tip, ray.base[1]]
                .map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`)
                .join(" ")}
            />
          ))}
        </g>
        <circle
          cx={BACK_CENTER.x}
          cy={BACK_CENTER.y}
          r={ECLIPSE.radius}
          fill={c.sumi}
          fillOpacity={0.96}
        />
        <circle
          cx={BACK_CENTER.x}
          cy={BACK_CENTER.y}
          r={ECLIPSE.rimRadius}
          fill="none"
          stroke={c.goldLeafGlint}
          strokeWidth={ECLIPSE.rimWidth}
        />
        <g fill={c.sumi} fillOpacity={0.6}>
          {DOTS.map((dot, index) => (
            <circle
              key={index}
              cx={dot.x.toFixed(2)}
              cy={dot.y.toFixed(2)}
              r={DOT_RING.dotRadius}
            />
          ))}
        </g>
        <BothWays>
          <UpperMotifs />
          <CornerMark />
          <CornerFlourish />
        </BothWays>
      </g>
      <g fill="none" stroke={c.sumi}>
        <rect
          x={outerInset}
          y={outerInset}
          width={W - outerInset * 2}
          height={H - outerInset * 2}
          rx={outerCorner}
          strokeWidth={outerWidth}
          strokeOpacity={0.9}
        />
        <rect
          x={innerInset}
          y={innerInset}
          width={W - innerInset * 2}
          height={H - innerInset * 2}
          rx={innerCorner}
          strokeWidth={innerWidth}
          strokeOpacity={0.55}
        />
      </g>
    </svg>
  );
}
