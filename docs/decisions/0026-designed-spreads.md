# ADR 0026: Spreads designed for a reader's situation

- Status: Accepted
- Date: 2026-12-03

## Context

The owner wants a reader to describe their situation in up to 500 characters and have a language model design a spread for it. The design covers how many cards, where they lie, and what each position asks. The model must also explain the design convincingly. A model is good at the words, but not at placing cards on a 3:2 table without overlap. Its output also has to stay short and predictable enough to keep cost and reading length in check.

## Decision

- **The model chooses, the code lays out.** A design names one of a fixed set of shapes, and the shape places the cards (`domain/spread/design/spreadShapes.ts`). The model never gives coordinates. Each shape has a fixed reading order:

  | Shape     | Cards | Reading order                                                                |
  | --------- | ----- | ---------------------------------------------------------------------------- |
  | `line`    | 1–6   | Left to right.                                                               |
  | `fork`    | 3–7   | A start, then upper and lower paths in turn. An odd one out closes the fork. |
  | `facing`  | 2–7   | Two columns in turn. An odd one out sits between them.                       |
  | `cross`   | 4–5   | Centre, then left, right, above and below.                                   |
  | `circle`  | 3–5   | Clockwise from twelve o'clock.                                               |
  | `pyramid` | 3–6   | Row by row from the top.                                                     |

  A test checks every shape at every count against the table's own overlap check at the standard card size. This is why `line` stops at 6 and `circle` at 5.

- **One source for the built-in layouts too.** The three-card, single-card, five-card cross and circle templates are laid out by the same shapes. Their coordinates are unchanged, byte for byte.
- **Limits live in one place** (`designLimits.ts`):
  - At most 7 cards. The 12 allowed in a hand-made spread would make readings long enough to be cut off and designs costlier.
  - A situation of 1–500 characters.
  - A reason of at most 60 characters per position.
  - A rationale of at most 200 characters.
  - Names, questions and the main question keep the spread's own limits.
- **A design is checked before it becomes a spread.** `spreadDesignIssues` lists everything wrong. `layOutDesign` turns a whole design into a layout, which becomes an ordinary spread with no template.
- **The application owns the flow** (`designSpread`):
  - It checks the situation and asks the `SpreadDesigner` port.
  - Every expected failure comes back as a result: `empty-situation`, `situation-too-long`, `visitor-limit`, `daily-limit`, `unavailable`, `invalid-design` or `cancelled`.
  - `FakeSpreadDesigner` stands in for the model until the server adapter exists.

## Consequences

- To add a shape, add it to the registry; the layout test covers it automatically.
- The page that asks for a design is a separate change.

## The designer on the server

- **Endpoint.** `POST /<slug>/api/v1/spread-designs` takes `{ situation }` and answers `{ design }`, or a reason (`visitor-limit`, `daily-limit`, `unavailable`). It is its own Pages Function beside the readings endpoint. The site scripts bundle both (`scripts/site/siteFunctions.ts`).
- **Shared handling.** Both AI endpoints share one pipeline in `src/server/endpointSupport.ts`: the origin check, the body size limit, JSON parsing, the configuration check, anonymous visitor keys, the usage-store migration, and logging. They also share one status table, `AI_ENDPOINT_STATUS`.
- **Limits.**
  - Designs are counted apart from readings: 3 per visitor and 150 for the site per day by default (`VISITOR_DAILY_SPREAD_DESIGNS`, `DAILY_SPREAD_DESIGNS`).
  - They use the same D1 table. Subjects are prefixed `spread-design:`, so reading rows need no migration.
- **Model call.**
  - The same model as readings, with thinking off, at most 1,800 output tokens and 20 s per attempt.
  - A design that fails to parse or breaks the rules gets one more attempt, so two attempts at most, which finish before the browser's 45 s wait.
  - The prompt reads the shapes, their counts and the limits from the domain. The reader's text appears only as JSON data.
- **Checks before serving.** The server refuses a design that breaks the rules or uses a certainty phrase. It logs why without quoting anyone.
- **In the browser.** `HttpSpreadDesigner` asks the endpoint where AI is on. Elsewhere, `UnavailableSpreadDesigner` stands in. Both are wired into the services as `spreadDesigner`.

## The crystal ball's page (now the letter page)

_The page was first a crystal ball; it became a letter on 2026-12-03 (see the amendment below). The bullets keep the names it had then._

- **Where it is.** A fourth cloth tab, the crystal ball, comes second, after the spreads. It uses violet cloth, and its icon is a ball on a stand with a star inside. The tab opens `#crystal-ball`, a page tucked in after the contents, which is pages 3–4, so the chapters now start on page 5.
- **Turns stay short.** In reading order the crystal ball sits halfway between the contents and the first chapter. Both are one leaf away from it, and the contents is still one leaf from the first chapter.
- **The flow.** It is one small state machine, `crystalBall.ts`, with five phases:
  - describing
  - designing, where the ball's mist breathes in opacity only and the reader can cancel
  - designed, which shows the main question, the rationale, a miniature of the layout and each position's reason
  - failed, which explains the reason and offers the contents
  - reading
- **Reading happens on this page.** The chapter's table starts from the design through `TableStart` (`{ kind: "spread" }`). Nothing goes to the library, and the table offers no editing. A finished round is recorded as 「水晶球牌陣」.
- **Kept for the visit, never stored.** `CrystalBallSessionProvider` holds the page's state above the book's pages, in memory only. The reader can turn to other tabs and come back to what they wrote, the design, and the phase they were in. A design still on its way finishes while they are elsewhere. A table left half drawn starts again from the design when they return. A reload or a new visit starts afresh, and nothing is written to the device. Describing again starts from what the reader wrote. (Amended 2026-12-03; at first, leaving the page let everything go.)
- **Facing pages.** The ball, or the design's summary, sits on the left page. The form, or the positions and the actions, sit on the right, which scrolls itself if a design runs long.

## Amendment 2026-12-03: a letter, not a crystal ball

The page never gazed into anything: it designs which questions to ask. A crystal ball promised foresight the page does not offer, so it became a letter.

- **The metaphor.** The reader writes their situation as a letter to an unnamed fortune-teller (「占卜師」), with no persona beyond that. The reply is the spread: how many cards, where they go, and what each one asks. The page says plainly that the fortune-teller does not predict, and only helps the reader ask clearly.
- **Names.** The tab is 「寫信」, with an unsealed envelope icon, still in violet cloth: a wine-red cloth was considered, but it reads as the burgundy spreads tab beside it. The page is `#letter`, titled "The Letter". A finished round is recorded as 「回信牌陣」; rounds already recorded keep 「水晶球牌陣」. In code, `crystal-ball/` became `letter/` (`LetterPage`, `LetterSession`, `letter.ts`).
- **The art.** A matte kraft envelope, its flap lifted a little over a soft shadow, on an uneven pile of other letters, one slid out from the bottom (`EnvelopeArt`). The book's table already holds a quill and ink, so the page does not draw them again. While a reply is on its way the top envelope bobs gently; when it opens, the pile falls away with it.
- **Opening the reply, once.** When a reply arrives, its flap folds up, a sheet rises out of the envelope and settles larger, the envelope falls away, and the designed positions appear on the sheet one by one, about two seconds in all. The sheet then stays as the page's picture of the layout, in place of the separate preview. It is CSS keyframes on `transform` and `opacity` only. SVG content has no stacking order to animate, so the flap is two shapes: the closed one folds to its hinge in front of the sheet, and the open one unfolds behind it.
  - The state machine records `opened`, so turning away and back, or returning from the table, shows the open reply without replaying.
  - Any key or a press on the reply skips to the end. The reply's question takes the focus and is read out with 「占卜師的回信到了」.
  - With reduced motion there is no envelope and no rising: the sheet and its cards fade in over 200 ms.
