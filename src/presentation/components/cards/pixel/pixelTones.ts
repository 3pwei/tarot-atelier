/**
 * The pixel deck's tones, named for what they paint. Drawings use these
 * names; only the palette below turns them into colours, so the deck can be
 * recoloured in one place.
 */
export const Tone = {
  /** The darkest night: card edges and outlines. */
  Ink: 0,
  /** The sky behind the pictures. */
  Sky: 1,
  /** Dusk purple: frames, ground and mountains. */
  Dusk: 2,
  /** Cream gold: stars, crowns, coins and the frame's line. */
  Gold: 3,
  Skin: 4,
  /** Rose pink: blush, hearts and warm robes. */
  Rose: 5,
  /** Deep night: the back's field and shadows. */
  Night: 6,
  /** Cocoa brown: hair, wood and wands. */
  Cocoa: 7,
  /** Milk white: highlights, blades and pale animals. */
  Cream: 8,
  /** Mint: grass, water and hoods. */
  Mint: 9,
} as const;

export type ToneName = keyof typeof Tone;

/** "Macaron night": a dark plum sky with pink, mint and cream-gold. */
export const MACARON_NIGHT: Readonly<Record<ToneName, string>> = Object.freeze({
  Ink: "#1b1433",
  Sky: "#2f2560",
  Dusk: "#5a4a96",
  Gold: "#ffd36e",
  Skin: "#ffe6d6",
  Rose: "#ff8fab",
  Night: "#231a47",
  Cocoa: "#7a4b3a",
  Cream: "#fffaf2",
  Mint: "#8fe3cf",
});

/** Colour of each tone index, in index order. */
export const PALETTE_BY_TONE: readonly string[] = (
  Object.keys(Tone) as ToneName[]
)
  .sort((a, b) => Tone[a] - Tone[b])
  .map((name) => MACARON_NIGHT[name]);
