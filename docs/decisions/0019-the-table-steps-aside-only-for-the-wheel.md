# ADR 0019: The table steps aside only for the wheel

- Status: Accepted
- Date: 2026-12-01
- Amends: the step back to 70% and the deck's size in [ADR 0005](0005-wash-and-choose-on-the-table.md)

## Context

From the moment the question was asked until every card had landed, the table was shown at 70%, so the pile, the vortex and the wheel had room. Since ADR 0017 the page opens blank, so before the shuffle there is nothing to make room for, and the owner found the spread too small there (the classic three's cards were 74 px wide on a desktop page). The owner asked for the spread to be larger, but never past the page. Of two ways offered, the owner chose to drop the step back before the shuffle rather than to scale each spread up to fill the page, and, while the wheel is out, to fit the positions into the room left above it.

## Decision

- **Full size until the wheel is out.** Before the shuffle and during the whirl the table is shown at full size, as when arranging and after the spread is dealt. Full size is the board itself, which stays inside its page.
- **Fit above the wheel.** From the gathering after a shuffle until the last chosen card lands (`wheelOut`), the positions are scaled about the table's centre and moved up so that every card fits in the room above the wheel (`fitAbove`, with `wheelHeight` from `cardWheel.ts`), never above full size. A spread low on the table, like the classic three, keeps full size and is only lifted; one that fills the table shrinks just enough. Before, a tall spread at 70% could still reach under the wheel.
- **The deck keeps its size.** The pack, the vortex and the wheel no longer follow the table's zoom: `DECK_CARD_WIDTH_CQW` is the largest position size at 70%, the size they were tuned at, for every spread.

## Consequences

- The classic three's cards are about 1.4 times as large before the shuffle and while choosing. Tall spreads are smaller than before while choosing, but no longer hidden by the wheel.
- Labels under the bottom row of a spread that reaches the table's lower edge (the circle's 「未見」) are cut off by the table's edge before the shuffle, as they already were once the spread was dealt.
