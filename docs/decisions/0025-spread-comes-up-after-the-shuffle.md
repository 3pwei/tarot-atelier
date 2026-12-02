# ADR 0025: The spread comes up after the shuffle

- Status: Accepted
- Date: 2026-12-03

## Context

Before the shuffle the table showed the spread's positions over the magic circle. While the cards were washing, the positions dimmed to 30 %. The owner wanted the table quieter before the shuffle, showing only the circle, with the spread appearing as the shuffle's outcome.

## Decision

- **When positions are hidden.** In play, positions are transparent while the dealer is `idle` or `shuffling`. Cards already lying in them are hidden too, as when a half-finished reading is reopened. Once the shuffle completes (`ready`), the positions fade in over `--spread-reveal-duration` (900 ms).
- **Arrange mode.** Positions always show while the reader is arranging them.
- **Reduced motion.** When motion is reduced, the positions appear at once, with no fade.
- **Hidden means hidden to the eye only.** Hidden positions take `pointer-events: none`, so a press or pinch reaches the table beneath. In play, a press on a position does nothing anyway. Their names stay in the accessibility tree, so a screen reader still hears the spread before the shuffle.
- **One rule in one place.** The rule lives in `table-deck.css`, keyed on the `data-phase`, `data-table-mode` and `data-motion` attributes that `DrawExperience` already sets. It replaces the earlier 30 % dim while shuffling.
- **Motion.** The fade changes only `opacity`, per ADR 0004.

## Consequences

- Readers see how many cards the spread holds only after shuffling. The position list below the table still names every position.
- Drawn cards still never return to the pack within a reading. A reshuffle washes only the cards left in it, and starting anew returns them all.
