# ADR 0018: A star shows where to press

- Status: Accepted
- Date: 2026-12-01
- Amends: [ADR 0017](0017-gold-stars-gather-into-a-whirlwind.md) — the shuffle's points of light are round

## Context

Since ADR 0017 a chapter opens on a blank page, and holding it shuffles. Players said they did not know to press and hold the page: the only sign was the status line under the table ("準備好了，按住牌桌洗牌"), which sits outside where they look. The owner compared three mock-ups (a breathing gold star, ink handwriting, a fingertip demonstration) and chose the star without words. In the same review the owner asked that the lights which fly in when the shuffle starts be round instead of pointed, with a lighter edge, while the cue keeps its star.

## Decision

- **A breathing star where the cards will gather.** A gold four-point star breathes at the pack's centre in a soft glow, sending out two rings of light. It sits exactly where the whirl gathers, so the first press lands where the shuffle begins, though a press anywhere on the table works as before.
- **Only when pressing would shuffle.** It shows while the shuffle can start (the question is asked, the table is waiting) and fades the moment the page is pressed. It never shows on the wheel, and not again in the same reading.
- **No words, decoration only.** It is `aria-hidden` and lets pointers through to the table. Keyboard and screen-reader users already have the pack's description and the status line, so nothing is read twice.
- **Less motion keeps it lit and still**, without rings.
- **Round shuffle lights.** Each flying light is a round point with no drawn edge: white at heart, it only fades paler and clearer outward into the paper, still one pre-drawn image. A spin would not show on a round light, so it only twinkles. The owner then asked for the tail to go too, so each light is a lone twinkling point.

## Consequences

- One more layer on the blank page, breathing on `transform` and `opacity` only, per ADR 0004; it is hidden (`visibility: hidden`) once the shuffle starts, so it costs nothing during the whirl.
- The flying lights lose their spin, which slightly lightens each frame of the whirl.
