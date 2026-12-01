# ADR 0020: Short names stay on the table, and fingers on positions pinch

- Status: Accepted
- Date: 2026-12-01
- Amends: [ADR 0019](0019-the-table-steps-aside-only-for-the-wheel.md)

## Context

Since ADR 0019 the table is at full size before the shuffle. Two old rough edges became easy to hit there. The short name under a spread's bottom row (the circle's 「未見」) was cut off by the table's lower edge, because the table placed and fitted the cards but not the names under them. And a pinch that started with a finger on a position did nothing, because the table ignored every press on a position, to leave it to arranging; full-size positions now cover more of the table.

## Decision

- **The names count as part of the spread.** Fitting the table measures each named position down to the bottom of its short name (`spreadBox`), so a name is kept whole wherever the cards are.
- **Full size unless a name would leave the table.** With no wheel out the table rests at full size (`keepOnTable`); only when a bottom name would cross the table's edge does the spread shrink and lift just enough to keep it whole. Spreads whose names already fit, like the classic three, do not move. Beside the wheel (`fitAbove`) the names stay above the wheel too.
- **The name's room follows the screen.** A name's type is set in `rem`, so its room in board units depends on the board's width and the reader's font size. `useSlotNameRoom` reads both whenever the board is laid out again, and `SLOT_NAME` holds the type's numbers for both the fit and the stylesheet.
- **In play, fingers on positions pinch.** A finger that comes down on a position joins a two-finger pinch. Alone it stays a tap on that position and never pans the table. While arranging, a press on a position still moves or turns it and never joins a pinch.

## Consequences

- The circle is a little smaller before the shuffle (about 0.9 on a phone), so that 「未見」 shows whole.
- A pinch that starts on the unseen pack in the middle before the shuffle behaves as before.
