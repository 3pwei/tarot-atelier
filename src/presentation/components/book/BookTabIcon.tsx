import type { BookTabId } from "@/presentation/components/book/bookTabs";

/** The pentagram's points, on a circle of radius 7.2, from the top. */
const PENTAGRAM = "M0 -7.2 L4.23 5.82 L-6.85 -2.22 L6.85 -2.22 L-4.23 5.82 Z";

/** A tab's embroidered icon, drawn in the tab's thread colour. */
export function BookTabIcon({ tab }: { readonly tab: BookTabId }) {
  return (
    <svg
      className="book-tab__icon"
      viewBox="-11 -11 22 22"
      aria-hidden="true"
      focusable="false"
    >
      {tab === "crystal-ball" && (
        // A crystal ball on its stand, a star kindled inside.
        <g>
          <g fill="none" stroke="currentColor" strokeLinecap="round">
            <circle cy="-2" r="7" strokeWidth="1.1" />
            <path d="M-5 6 Q0 8.4 5 6 L6.4 9.6 H-6.4 Z" strokeWidth="1" />
          </g>
          <path
            d="M0 -6.2 L1 -3 L4.2 -2 L1 -1 L0 2.2 L-1 -1 L-4.2 -2 L-1 -3 Z"
            fill="#f3e3a8"
          />
        </g>
      )}
      {tab === "spreads" && (
        <g fill="none" stroke="currentColor" strokeLinejoin="round">
          <circle r="9.6" strokeWidth="1" />
          <circle r="7.8" strokeWidth="0.8" />
          <path d={PENTAGRAM} strokeWidth="1" />
        </g>
      )}
      {tab === "codex" && (
        // Two cards overlapping, as a jumper shows behind its card.
        <g fill="currentColor">
          <rect
            x="-8"
            y="-8"
            width="9"
            height="14"
            rx="1.4"
            opacity="0.6"
            transform="rotate(-14)"
          />
          <rect
            x="-1.5"
            y="-6"
            width="9"
            height="14"
            rx="1.4"
            transform="rotate(12)"
          />
        </g>
      )}
      {tab === "records" && (
        // A written page and the quill that wrote it.
        <g fill="none" stroke="currentColor" strokeLinecap="round">
          <path
            d="M-6 -7 H5 Q7 -7 7 -5 V6 H-4 Q-6 6 -6 4 Z"
            strokeWidth="1.1"
          />
          <path d="M-3 -3 H3 M-3 0 H3 M-3 3 H1" strokeWidth="0.9" />
          <path d="M2 4 L10 -8" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
}
