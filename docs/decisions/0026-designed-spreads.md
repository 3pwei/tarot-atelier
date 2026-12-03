# ADR 0026: Spreads designed for a reader's situation

- Status: Accepted (core); the designer and the page follow in later changes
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
- The model's prompt, the server endpoint, usage limits and the page are separate changes. They will read the shapes, reading orders and limits from here.
