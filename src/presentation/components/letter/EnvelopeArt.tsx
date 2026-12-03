import { useId, type CSSProperties } from "react";
import type { Spread } from "@/domain/spread/types";
import { LETTER_COPY as COPY } from "@/presentation/components/letter/letterCopy";

/*
 * The letter page's art, drawn for this project (see docs/art-direction.md):
 * a paper envelope, unsealed, beside a quill in its inkwell. The reply scene
 * draws the same envelope in layers, so its letter can rise from inside it.
 * All coordinates are in one 240 × 200 box.
 */

const VIEW_BOX = "0 0 240 200";

/** A reply is opened once, then shown still. */
export type ReplyStage = "opening" | "open";

/** The envelope's corners, and the tip of its flap closed or open. */
const ENVELOPE = Object.freeze({
  left: 36,
  right: 176,
  top: 100,
  bottom: 190,
  middle: 106,
  closedTip: 148,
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
      <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#efe1c2" />
        <stop offset="1" stopColor="#dfc9a0" />
      </linearGradient>
      <linearGradient id={`${id}-flap`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e6d3ad" />
        <stop offset="1" stopColor="#d5bd92" />
      </linearGradient>
      <linearGradient id={`${id}-inside`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#a68859" />
        <stop offset="1" stopColor="#bfa273" />
      </linearGradient>
      <linearGradient id={`${id}-sheet`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fdf8ec" />
        <stop offset="1" stopColor="#f1e6cd" />
      </linearGradient>
      <linearGradient id={`${id}-quill`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#f7f2e6" />
        <stop offset=".6" stopColor="#e4dccb" />
        <stop offset="1" stopColor="#b9ad96" />
      </linearGradient>
      <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#141c26" />
        <stop offset=".35" stopColor="#3a4a5c" />
        <stop offset="1" stopColor="#0d1218" />
      </linearGradient>
      <radialGradient id={`${id}-shadow`}>
        <stop offset="0" stopColor="#2a1a0c" stopOpacity=".35" />
        <stop offset="1" stopColor="#2a1a0c" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

const { left, right, top, bottom, middle, closedTip, openTip } = ENVELOPE;

function Shadow({ paint }: { readonly paint: (name: string) => string }) {
  return (
    <ellipse
      cx={middle}
      cy={bottom + 3}
      rx="80"
      ry="7"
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
      <path
        d={`M${left} ${top} L${middle} ${top + 46} L${right} ${top} V${bottom} H${left} Z`}
        fill={paint("front")}
        stroke="#b49a72"
        strokeWidth=".8"
        strokeLinejoin="round"
      />
      <path
        d={`M${left} ${bottom} L${middle - 8} ${top + 52} M${right} ${bottom} L${middle + 8} ${top + 52}`}
        stroke="#c8b088"
        strokeWidth=".7"
        fill="none"
      />
    </g>
  );
}

function FlapClosed({
  paint,
  className,
}: {
  readonly paint: (name: string) => string;
  readonly className?: string;
}) {
  return (
    <path
      className={className}
      d={`M${left} ${top} H${right} L${middle} ${closedTip} Z`}
      fill={paint("flap")}
      stroke="#b0956a"
      strokeWidth=".8"
      strokeLinejoin="round"
    />
  );
}

function FlapOpen({ paint }: { readonly paint: (name: string) => string }) {
  return (
    <path
      className="reply-art__flap-open"
      d={`M${left} ${top} H${right} L${middle} ${openTip} Z`}
      fill={paint("inside")}
      stroke="#b0956a"
      strokeWidth=".8"
      strokeLinejoin="round"
    />
  );
}

function QuillAndInkwell({
  paint,
}: {
  readonly paint: (name: string) => string;
}) {
  return (
    <g>
      <path
        d="M226 62 C214 82 206 112 206 150 C212 120 220 92 232 66 Z"
        fill={paint("quill")}
        stroke="#a99c84"
        strokeWidth=".6"
      />
      <path
        d="M228 66 C218 92 210 120 207 156"
        stroke="#8f816a"
        strokeWidth=".9"
        fill="none"
      />
      <g stroke="#cfc4ae" strokeWidth=".5">
        <path d="M222 80 l7 -4 M219 92 l8 -4 M216 104 l8 -3 M213 116 l7 -2" />
      </g>
      <ellipse cx="210" cy="187" rx="20" ry="4" fill={paint("shadow")} />
      <path
        d="M194 160 q16 -6 32 0 l-2 24 q-14 5 -28 0 z"
        fill={paint("glass")}
      />
      <rect x="201" y="150" width="18" height="10" rx="2" fill="#1d1a18" />
      <path
        d="M199 166 q3 8 2 16"
        stroke="#9fb3c6"
        strokeWidth="1.2"
        opacity=".5"
        fill="none"
      />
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
      <QuillAndInkwell paint={paint} />
      <g className="envelope-art__envelope">
        <Inside paint={paint} />
        <Front paint={paint} />
        <FlapClosed paint={paint} />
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
          <QuillAndInkwell paint={paint} />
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
          <FlapClosed paint={paint} className="reply-art__flap-closed" />
        </g>
      )}
    </svg>
  );
}
