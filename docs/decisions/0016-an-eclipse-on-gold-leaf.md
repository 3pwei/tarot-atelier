# ADR 0016: The card back is an eclipse on gold leaf

- Status: Accepted
- Date: 2026-11-29
- Supersedes: the star-dial back of Phase 02 ([art direction](../art-direction.md))

## Context

The owner is redrawing the shuffle as gold stars that gather into a whirlwind and turn into cards (the next change). The old back, a gilt eight-point star on night blue, did not belong to that picture. The owner compared mock-ups and chose an eclipse printed in ink on gold leaf ("金底墨紋"), with stars and the moon as its main motifs, Western tarot elements, the milespapa mark small in two opposite corners and no text.

## Decision

- **An eclipse in ink on gold leaf.** A black sun with a bright rim sits in a corona of 24 tapering rays over a soft ink wash; an oval ring of twelve dots surrounds it; a crescent and two four-pointed stars stand above it.
- **Symmetric under a half turn.** The crescent, stars, corner flourishes and brand mark each have a twin turned upside down, and every computed point (rays, dots, specks) has one too, so a reversed card cannot be told from its back. A test checks the geometry.
- **The milespapa mark, small, in two corners.** It is traced into `brandMark.ts`, a unit-sized outline that any drawing can scale; the back prints it top-left and, turned, bottom-right. It is the owner's own mark, used with the owner's approval.
- **No text** on the back.
- **The pack's edge turns gold** to match: its slices are gold leaf parted by a faint ink line.
- **Pre-rendered images are captured from the codex.** `pnpm thumbnails` had looked for the library and the pack on the home page, which the book replaced. It now opens the codex and lays each face, and the back, alone on a stage at the capture width, so the book's layout and clipping cannot change the images.

## Consequences

- Every back on the site changes at once: the pack, the vortex, the wheel, a card before it is revealed and the codex. Card faces stay on kraft paper.
- The face thumbnails are captured again; they look the same and are four pixels larger (356 × 536), since the capture no longer includes the old grid's padding.
