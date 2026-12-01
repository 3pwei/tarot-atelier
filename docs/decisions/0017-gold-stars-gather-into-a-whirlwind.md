# ADR 0017: Gold stars gather into a whirlwind

- Status: Accepted
- Date: 2026-11-29
- Supersedes: the visible pack and the look of the vortex in [ADR 0005](0005-wash-and-choose-on-the-table.md); letting go, the heap and the wheel stay as they are

## Context

The owner wanted the shuffle redrawn after the Marauder's Map: a chapter opens on a blank page, and holding it calls the cards up out of nothing. Over a series of mock-ups the owner settled every part of it: stars rather than ink, gathering in waves; a whirlwind seen from above, fast and unruly but always turning one way; the view closing in with a wind blowing out of the page; and each star turning into a card edge-on ("翻轉現身"). The owner also asked that performance come first and that motion stay CSS, per ADR 0004.

## Decision

- **The page opens blank.** The pack is never shown. It stays in place, clear, so the space bar and Enter still hold it and its focus ring shows where it is; pointers press the whole table as before. A tap or a press on the page starts the shuffle.
- **Stars gather in waves.** One star, then two, four and eight in all, then every remaining one: thirty-two in all, one for each card in the air. The owner asked for forty first, with thirty-two agreed as the fallback if forty measured slower than the old vortex; it did on a throttled desktop (below). Each spirals in from past the page's edge (0.7 s), and the waves follow so closely that one has not arrived before the next sets off. Each wave sends a ring of light out from the eye and knocks the page; a soft gold light gathers with the stars. Each is a round point of light that twinkles and trails a tapering tail (round rather than pointed, with a pale edge, since [ADR 0018](0018-a-star-shows-where-to-press.md)). The inner rings fill first, so the whirl grows outward.
- **A whirlwind seen from above.** Five rings round one eye, inner rings faster. Each ring is three layers, each one motion: its centre drifts, an uneven extra turn makes its pace rise and fall ("亂亂的"), and a steady turn carries it. Every turn goes the same way; the gusts never turn back.
- **The view closes in and the wind rises.** Once every star is in place the whirl grows from a third of its size to full size (2.4 s). A third of the way in the page starts to shake and paper scraps blow out towards the viewer. There is no rotating swirl line, no ink blot in the eye and no page corner lifting; the owner had each removed.
- **Stars turn into cards edge-on.** One after another, in the order they came, each star shrinks to a point while its card turns from edge-on into view with a flash of gold (0.5 s), all within a second. Cards trail one to three fading copies of themselves as they travel, as the owner's mock-up showed.
- **Letting go early plays the rest faster.** The cards come down only once the whirl is complete. A person who lets go earlier sees the rest at 2.5 times the speed (`playbackRate`, set by script, which only changes timing); a quick tap sees all of it that fast. Then, as before, every card floats down flat onto the middle of the table and gathers in a loose heap where the wheel opens.
- **Reduced motion** shows the cards in their rings without the stars, and nothing waits for a whirl.

## Consequences

- One source of timing and geometry: `tableVortex.ts`. The stylesheet reads it as custom properties.
- The fireflies, the opening breath and ring, the pack thinning and the cards drawn out of the pack are gone, with the buzz that went with the ring.
- Thirty-two cards are drawn in the air instead of twenty. Rings turn as whole layers; only the stars and the cards turning into view animate on their own. To keep it light: each star is one pre-drawn image with a single twinkle; its spiral in is one motion; a card waiting in the air and a star that has gone are hidden, so they are not drawn; a card's fading copies are part of its own picture; and the whirl is not masked (masking it cost about a fifth of the frame rate on a throttled phone), so cards are cut off at the table's edges, as in ADR 0005.
- `pnpm perf` at 4× CPU throttle on the same machine, `hold-vortex` (the first two seconds of holding): desktop 59 → 52–54 fps, phone (375 px) 59.5 → 58–59.5 fps; `settle-and-wheel`: desktop 42 → 46–47, phone 54 → 45–49.
