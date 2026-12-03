# ADR 0023: Cloth tabs on the book's edge

- Status: Accepted
- Date: 2026-12-02

## Context

Every section was reached through the contents page: the spreads as chapters, the codex and the records as an appendix. Moving between a reading and the codex meant turning back to the contents each time. The owner chose a set of bookmarks that stay with the book, after comparing ribbons, brass medallions, kraft tags and six kinds of side tab: three-coloured cloth tabs, icons only, in the order spreads, codex, records.

## Decision

- **Three cloth tabs** (`BookTabs`, listed once in `bookTabs.ts`):
  - 牌陣 (spreads) is burgundy, with a pentagram in a double ring, and opens the contents.
  - 牌庫 (the codex) is indigo, with two overlapping cards like a jumper behind its card, and opens the codex.
  - 紀錄 (the records) is forest green, with a written page and its quill, and opens the records.
  - A new section is one more entry in `BOOK_TABS`.
- **Icons only.** Each tab is a link named for its section. The name is read aloud, and shown on hover and on keyboard focus. The open section's tab (`aria-current="page"`) lies on the page, stitched in gold; the other tabs are tucked under the page, and come out over it only while pointed at or focused, so their names can show. The spreads tab is open on the contents and in every chapter.
- **Where they sit.** On a wide screen the tabs stand out from the right page's fore-edge. On a phone they stand above the page's top edge, sharing its width equally, and the page gives up their height. Both the spread and the tabs' frame are sized from one set of CSS variables (`--book-spread-*`, `--book-tab-reach`), so the tabs always line up with the book's edges. They belong to the right-hand page, so they show once the book is open, not on the cover, and on a phone, which shows one page at a time, not on the frontispiece, the spread's left page.
- **The contents lists the spreads.** The codex and the records leave the contents for their tabs. Their place in the book, page numbers and running heads are unchanged.
- **Links stay links.** Tabs carry the section's hash (`#codex`, `#records`, `#contents`), so a modified click opens a new tab and every old link still works. A plain click turns to the section with the book's own page turn.

## Consequences

- On a phone the open book is 30 px shorter, to leave room for the tabs.
- The book is its own layer (`isolation: isolate`), so tabs tucked under its pages still lie above the desk.
- The cloth is old: faded dye, a coarse weave, tea stains, a frayed edge and stitches worn through. All of it is static SVG noise in CSS (a background, a mask and a drop shadow), drawn once, with no motion.
- The tabs move only by `transform`, and show their names only by `opacity`, per ADR 0004. With reduced motion they do not animate.
- What happens to a reading in progress when the reader turns to another section is unchanged for now: it is cleared, as before.

## Amendments

- **2026-12-03: one press, a printed page.** A press on a tab now lays its page out first. Reaching for a tab (pointer over it, pressed or focused) starts this early. The leaf turns once a copy of the page is ready (`useTurnOncePrinted`), so it lands with the page printed on it, as a lit contents entry does. Before this, a tab turned at once and the leaf was blank paper until it landed. If the copy is not ready within 600 ms, the turn goes ahead on a blank leaf. With reduced motion there is no wait.
- **2026-12-03: larger on a wide screen.** On a wide screen the fore-edge tabs are half as large again as before: 42 px reach, 69 px tall, 33 px icons. The spread leaves room for them on either side.
- **2026-12-03: a fourth tab.** The crystal ball's tab (since renamed 「寫信」, an envelope; see ADR 0026) comes second, after the spreads, in violet cloth (see ADR 0026). On a phone the four tabs share the page's top edge equally.
