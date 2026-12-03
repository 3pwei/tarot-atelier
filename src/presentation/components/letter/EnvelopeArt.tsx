import { useId, type CSSProperties } from "react";
import type { Spread } from "@/domain/spread/types";
import { LETTER_COPY as COPY } from "@/presentation/components/letter/letterCopy";

/*
 * The letter page's art, drawn for this project (see docs/art-direction.md):
 * a matte kraft envelope, unsealed, its flap lifted a little, on an uneven
 * pile of other letters; one has slid out from the bottom. The reply scene
 * draws the same envelope in layers, so its letter can rise from inside it.
 * All coordinates are in one 240 × 200 box.
 */

const VIEW_BOX = "0 0 240 212";

/** A reply is opened once, then shown still. */
export type ReplyStage = "opening" | "open";

/**
 * The envelope's corners; the tip of its flap, lifted a little (so drawn
 * short) or folded right open; and how far the lifted flap's shadow falls.
 */
const ENVELOPE = Object.freeze({
  left: 36,
  right: 176,
  top: 100,
  bottom: 190,
  middle: 106,
  liftedTip: 134,
  liftedShadowTip: 153,
  openTip: 54,
});

/** The folded sheet inside, and the table drawn on it. */
const SHEET = Object.freeze({ x: 46, y: 104, width: 120, height: 82 });
const TABLE = Object.freeze({ x: 54, y: 124, width: 104, height: 58 });
const CARD = Object.freeze({ width: 12, height: 18 });

/** Where a position sits on the sheet's table; positions span 0–1 each way. */
function cardCentre(x: number, y: number) {
  return {
    cx: TABLE.x + (0.08 + x * 0.84) * TABLE.width,
    cy: TABLE.y + (0.12 + y * 0.76) * TABLE.height,
  };
}

function useArtIds() {
  const id = useId().replace(/:/gu, "");
  return { id, paint: (name: string) => `url(#${id}-${name})` };
}

function Gradients({ id }: { readonly id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-front`} x1="0" y1="0" x2=".3" y2="1">
        <stop offset="0" stopColor="#d1b08d" />
        <stop offset="1" stopColor="#bf9c78" />
      </linearGradient>
      <linearGradient id={`${id}-pile`} x1="0" y1="0" x2=".3" y2="1">
        <stop offset="0" stopColor="#c7a582" />
        <stop offset="1" stopColor="#b3916e" />
      </linearGradient>
      <linearGradient id={`${id}-flap`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c4a27e" />
        <stop offset="1" stopColor="#d4b592" />
      </linearGradient>
      <linearGradient id={`${id}-inside`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7a5e44" />
        <stop offset="1" stopColor="#a5845f" />
      </linearGradient>
      <linearGradient id={`${id}-flap-shadow`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3b2614" stopOpacity=".32" />
        <stop offset="1" stopColor="#3b2614" stopOpacity="0" />
      </linearGradient>
      {/* Kraft's fine speckle, laid over the paper's own colour. */}
      <pattern
        id={`${id}-kraft`}
        width="9"
        height="9"
        patternUnits="userSpaceOnUse"
      >
        <circle cx="1.5" cy="2" r=".45" fill="#8a6a4c" opacity=".28" />
        <circle cx="6" cy="5.5" r=".35" fill="#8a6a4c" opacity=".22" />
        <circle cx="3.5" cy="7.5" r=".4" fill="#e6cfb2" opacity=".5" />
        <path
          d="M5 1.5 l2.2 .6"
          stroke="#8a6a4c"
          strokeWidth=".3"
          opacity=".2"
        />
        <path
          d="M.5 5 l1.8 -.3"
          stroke="#e6cfb2"
          strokeWidth=".3"
          opacity=".45"
        />
      </pattern>
      <linearGradient id={`${id}-sheet`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fdf8ec" />
        <stop offset="1" stopColor="#f1e6cd" />
      </linearGradient>
      <radialGradient id={`${id}-shadow`}>
        <stop offset="0" stopColor="#2a1a0c" stopOpacity=".28" />
        <stop offset="1" stopColor="#2a1a0c" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

const {
  left,
  right,
  top,
  bottom,
  middle,
  liftedTip,
  liftedShadowTip,
  openTip,
} = ENVELOPE;

const KRAFT_EDGE = "#a88866";

/** A kraft surface: the paper's colour, then its speckle over it. */
function Kraft({
  d,
  paint,
  colour,
}: {
  readonly d: string;
  readonly paint: (name: string) => string;
  readonly colour: string;
}) {
  return (
    <>
      <path d={d} fill={paint(colour)} />
      <path
        d={d}
        fill={paint("kraft")}
        stroke={KRAFT_EDGE}
        strokeWidth=".7"
        strokeLinejoin="round"
      />
    </>
  );
}

function Shadow({ paint }: { readonly paint: (name: string) => string }) {
  return (
    <ellipse
      cx={middle}
      cy={bottom + 3}
      rx="100"
      ry="9"
      fill={paint("shadow")}
    />
  );
}

function Inside({ paint }: { readonly paint: (name: string) => string }) {
  return (
    <rect
      x={left}
      y={top}
      width={right - left}
      height={bottom - top}
      rx="2"
      fill={paint("inside")}
    />
  );
}

function Front({ paint }: { readonly paint: (name: string) => string }) {
  return (
    <g>
      <Kraft
        d={`M${left} ${top} L${middle} ${top + 46} L${right} ${top} V${bottom} H${left} Z`}
        paint={paint}
        colour="front"
      />
      <path
        d={`M${left} ${bottom} L${middle - 8} ${top + 52} M${right} ${bottom} L${middle + 8} ${top + 52}`}
        stroke="#b39270"
        strokeWidth=".6"
        fill="none"
      />
    </g>
  );
}

/**
 * The flap lifted a little off the front: drawn short, with its shadow
 * falling on the paper below it.
 */
function FlapLifted({
  paint,
  className,
}: {
  readonly paint: (name: string) => string;
  readonly className?: string;
}) {
  return (
    <g className={className}>
      <path
        d={`M${left} ${top + 1} H${right} L${middle} ${liftedShadowTip} Z`}
        fill={paint("flap-shadow")}
      />
      <Kraft
        d={`M${left} ${top} H${right} L${middle} ${liftedTip} Z`}
        paint={paint}
        colour="flap"
      />
      <path
        d={`M${left + 2} ${top + 0.5} H${right - 2}`}
        stroke="#e3c9a8"
        strokeWidth=".9"
        opacity=".8"
      />
    </g>
  );
}

function FlapOpen({ paint }: { readonly paint: (name: string) => string }) {
  return (
    <g className="reply-art__flap-open">
      <Kraft
        d={`M${left} ${top} H${right} L${middle} ${openTip} Z`}
        paint={paint}
        colour="flap"
      />
    </g>
  );
}

/** A letter in the pile: which side faces up, and where it lies. */
interface LooseLetter {
  readonly side: "flap" | "address";
  readonly x: number;
  readonly y: number;
  readonly turn: number;
  readonly scale: number;
}

/**
 * The pile under the reply, drawn bottom first: deliberately uneven, with
 * one letter slid out from the very bottom toward the lower left.
 */
const PILE: readonly LooseLetter[] = Object.freeze([
  { side: "address", x: 58, y: 166, turn: -18, scale: 0.85 },
  { side: "address", x: 148, y: 62, turn: -21, scale: 1 },
  { side: "flap", x: 71, y: 78, turn: 6, scale: 1 },
  { side: "flap", x: 166, y: 108, turn: 13, scale: 1 },
]);

const LOOSE = Object.freeze({ width: 120, height: 72 });

function LooseEnvelope({
  letter,
  paint,
}: {
  readonly letter: LooseLetter;
  readonly paint: (name: string) => string;
}) {
  const w = LOOSE.width / 2;
  const h = LOOSE.height / 2;
  const outline = `M${-w} ${-h} H${w} V${h} H${-w} Z`;
  return (
    <g
      transform={`translate(${letter.x} ${letter.y}) rotate(${letter.turn}) scale(${letter.scale})`}
    >
      <rect
        x={-w + 1.5}
        y={-h + 2}
        width={LOOSE.width}
        height={LOOSE.height}
        fill="#3b2614"
        opacity=".12"
      />
      <Kraft d={outline} paint={paint} colour="pile" />
      {letter.side === "flap" ? (
        <path
          d={`M${-w} ${-h} L0 4 L${w} ${-h} M${-w} ${h} L-6 8 M${w} ${h} L6 8`}
          fill="none"
          stroke={KRAFT_EDGE}
          strokeWidth=".7"
        />
      ) : (
        <g stroke="#8a6a4c" strokeWidth=".9" opacity=".55" fill="none">
          <path d="M-14 4 h38 M-14 12 h30 M-14 20 h34" />
          <rect x={w - 20} y={-h + 7} width="13" height="16" />
        </g>
      )}
    </g>
  );
}

function Pile({ paint }: { readonly paint: (name: string) => string }) {
  return (
    <g>
      {PILE.map((letter) => (
        <LooseEnvelope
          key={`${letter.x}-${letter.y}`}
          letter={letter}
          paint={paint}
        />
      ))}
    </g>
  );
}

/**
 * The envelope waiting to be written, or on its way (`travelling`: it bobs
 * gently, in transform only).
 */
export function EnvelopeArt({
  motion,
}: {
  readonly motion: "still" | "travelling";
}) {
  const { id, paint } = useArtIds();
  return (
    <svg
      className="envelope-art"
      data-motion={motion}
      viewBox={VIEW_BOX}
      aria-hidden="true"
      focusable="false"
    >
      <Gradients id={id} />
      <Shadow paint={paint} />
      <Pile paint={paint} />
      <g className="envelope-art__envelope">
        <Inside paint={paint} />
        <Front paint={paint} />
        <FlapLifted paint={paint} />
      </g>
    </svg>
  );
}

/**
 * The reply: a sheet with the designed spread drawn on it. While `opening`,
 * the envelope's flap folds up, the sheet rises out and settles, and the
 * envelope falls away; the cards then appear one by one. `open` is the end of
 * that, drawn still. Motion is CSS on transform and opacity (letter.css).
 */
export function ReplyArt({
  spread,
  stage,
}: {
  readonly spread: Spread;
  readonly stage: ReplyStage;
}) {
  const { id, paint } = useArtIds();
  const opening = stage === "opening";
  return (
    <svg
      className="reply-art"
      data-stage={stage}
      viewBox={VIEW_BOX}
      role="img"
      aria-label={`${COPY.preview}：${spread.positions.length} 張`}
      focusable="false"
    >
      <Gradients id={id} />
      {opening && (
        <g className="reply-art__away">
          <Shadow paint={paint} />
          <Pile paint={paint} />
          <Inside paint={paint} />
          <FlapOpen paint={paint} />
        </g>
      )}
      <g className="reply-art__sheet">
        <rect
          x={SHEET.x + 2}
          y={SHEET.y + 2}
          width={SHEET.width}
          height={SHEET.height}
          rx="1.5"
          fill="#3d2a18"
          opacity=".12"
        />
        <rect
          x={SHEET.x}
          y={SHEET.y}
          width={SHEET.width}
          height={SHEET.height}
          rx="1.5"
          fill={paint("sheet")}
          stroke="#cbb894"
          strokeWidth=".6"
        />
        <path
          d={`M${SHEET.x + 10} ${SHEET.y + 8} h64 M${SHEET.x + 10} ${SHEET.y + 14} h44`}
          stroke="#a8977a"
          strokeWidth="1"
          strokeLinecap="round"
        />
        {spread.positions.map((position, order) => {
          const { cx, cy } = cardCentre(position.x, position.y);
          return (
            <g
              key={position.id}
              className="reply-art__card"
              style={
                {
                  "--order": order,
                  transformOrigin: `${cx}px ${cy}px`,
                } as CSSProperties
              }
            >
              <rect
                x={cx - CARD.width / 2}
                y={cy - CARD.height / 2}
                width={CARD.width}
                height={CARD.height}
                rx="1"
                fill="#f8efd9"
                stroke="#4f3a63"
                strokeWidth=".8"
              />
              <text
                x={cx}
                y={cy + 2.6}
                textAnchor="middle"
                fontSize="7.5"
                fill="#4f3a63"
              >
                {position.index}
              </text>
            </g>
          );
        })}
      </g>
      {opening && (
        <g className="reply-art__away">
          <Front paint={paint} />
          <FlapLifted paint={paint} className="reply-art__flap-closed" />
        </g>
      )}
    </svg>
  );
}
