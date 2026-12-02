# ADR 0022: A pixel night deck

- Status: Accepted
- Date: 2026-12-02
- Builds on: [ADR 0021](0021-decks-share-the-tarot-and-bring-their-own-art.md)

## Context

The owner asked for a second deck: pixel art, a dark back with stars, a moon and the milespapa mark, symmetric under a half turn. After comparing five palettes, five back layouts and four ways of drawing the faces, the owner chose round two-heads-tall characters (Q 版角色式), the compass-star back (星芒羅盤), the "macaron night" palette, and asked for it to be cuter: bigger heads, shining eyes, blushing cheeks, flat ground with grass and flowers.

## Decision

- **Drawn in code, like the standard deck.** Every picture is a pure function of the card (`cards/pixel/`), so the art has recorded authorship (this repository) and no licence questions. `PixelCanvas` draws in tones (palette indices) on a 54 × 81 grid, the 2 : 3 of every card; `pixelPaths` turns a picture into one SVG path per tone with `shape-rendering="crispEdges"`, sharp at any size.
- **One palette, named tones.** Drawings use tone names (`Ink`, `Sky`, `Gold`, `Rose`, `Mint`…); only `MACARON_NIGHT` gives them colours, so the deck can be recoloured in one place.
- **The faces follow rules.** Each major has a scene that keeps its traditional emblem, told by a round character. Each suit is one character (wands: a pink adventurer; cups: a hooded bard; swords: a helmeted knight; pentacles: a merchant in a gold robe). Aces show the emblem held from a cloud; two to ten show that many emblems above the character; page, knight, queen and king add a raised emblem, a pony, a throne and crown, and a beard. Heavy or restful cards show it on the face: a tear (the Ten of Wands, the Three, Five, Eight, Nine and Ten of Swords…) or closed eyes (the Four of Cups and of Swords).
- **The back is symmetric by construction.** Only its upper half is drawn; `completeHalfTurn` copies it, so a reversed back is identical pixel for pixel. The brand mark is rasterised from the same trace the eclipse back uses (`brandMarkPolygons`), whose SVG paths are unchanged.
- **One back image for the table.** The style gives its back as a data-URL SVG (`backImageUrl`), drawn once per page and shared by the pack, the 32 cards of the whirl and the wheel, as the standard deck shares its pre-rendered back.
- **Plain face stock.** The pixel faces print edge to edge on their own night sky (`faceStock: "plain"`), as the product rule now allows.
- **Registered as the second deck.** The standard deck stays the default; the codex's deck switcher appears now that there are two, and the choice is remembered (ADR 0021).

## Consequences

- `pnpm perf` gains a scenario for the pixel deck's whirl and wheel; it measures alongside the standard deck's.
- Pictures are cached per card after the first draw. A change to any drawing is a change in `cards/pixel/`, covered by tests that every card has a face of the card's size, every face is unique, every pixel is in the palette and the back survives a half turn.
- The number cards share a pose per suit; giving each its own prop is a follow-up the owner may ask for.
