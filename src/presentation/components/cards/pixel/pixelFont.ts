import type { PixelCanvas } from "@/presentation/components/cards/pixel/pixelCanvas";

/** A 3 × 5 pixel font for card numerals: Roman for majors, ranks for minors. */
const GLYPHS: Readonly<Record<string, readonly string[]>> = Object.freeze({
  "0": ["111", "101", "101", "101", "111"],
  I: ["111", "010", "010", "010", "111"],
  V: ["101", "101", "101", "101", "010"],
  X: ["101", "101", "010", "101", "101"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["110", "001", "010", "100", "111"],
  "3": ["110", "001", "010", "001", "110"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "110", "001", "110"],
  "6": ["011", "100", "110", "101", "010"],
  "7": ["111", "001", "010", "010", "010"],
  "8": ["010", "101", "010", "101", "010"],
  "9": ["010", "101", "011", "001", "110"],
  A: ["010", "101", "111", "101", "101"],
  P: ["110", "101", "110", "100", "100"],
  N: ["101", "111", "111", "101", "101"],
  Q: ["010", "101", "101", "010", "001"],
  K: ["101", "110", "100", "110", "101"],
});

const GLYPH_ADVANCE = 4;

export function hasGlyphs(text: string): boolean {
  return [...text].every((character) => Object.hasOwn(GLYPHS, character));
}

/** Writes `text` centred across `width`, its top at `top`. */
export function writeCentred(
  canvas: PixelCanvas,
  text: string,
  width: number,
  top: number,
  tone: number,
): void {
  let left = Math.round((width - (text.length * GLYPH_ADVANCE - 1)) / 2);
  for (const character of text) {
    GLYPHS[character]?.forEach((row, y) => {
      [...row].forEach((cell, x) => {
        if (cell === "1") canvas.dot(left + x, top + y, tone);
      });
    });
    left += GLYPH_ADVANCE;
  }
}

const ROMAN: readonly (readonly [number, string])[] = [
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** A major's numeral as printed: 0 for the Fool, Roman otherwise. */
export function romanNumeral(value: number): string {
  if (value === 0) return "0";
  let rest = value;
  let text = "";
  for (const [amount, letters] of ROMAN) {
    while (rest >= amount) {
      text += letters;
      rest -= amount;
    }
  }
  return text;
}
