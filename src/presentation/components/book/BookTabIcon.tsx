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
      {tab === "letter" && (
        // An envelope, its flap folded down; no seal.
        <g
          fill="none"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <rect
            x="-9"
            y="-6"
            width="18"
            height="12.5"
            rx="1.2"
            strokeWidth="1.1"
          />
          <path d="M-9 -5.4 L0 1.6 L9 -5.4" strokeWidth="1.1" />
          <path d="M-9 6 L-3 1.2 M9 6 L3 1.2" strokeWidth="0.7" opacity="0.7" />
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
