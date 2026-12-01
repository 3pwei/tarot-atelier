"use client";

import {
  useLayoutEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type RefObject,
} from "react";
import { ProceduralBack } from "@/presentation/components/cards/ProceduralBack";
import {
  AFTERIMAGES,
  rotationOf,
  seededRandom,
  shortestTurn,
  STAR_ARRIVE_MS,
  STAR_ARRIVE_TURN_DEG,
  STAR_START_REACH,
  STAR_TURN_MS,
  VORTEX_CENTER,
  VORTEX_HURRY_RATE,
  VORTEX_RINGS,
  VORTEX_WAVES,
  vortexStars,
  WIND_FROM_ZOOM_SHARE,
  WIND_SCRAP_MS,
  windScraps,
  ZOOM_FROM_SCALE,
  ZOOM_MS,
  ZOOM_START_MS,
  type VortexStar,
} from "@/presentation/components/draw/tableVortex";

interface TableVortexProps {
  /** A new value scatters the stars and cards differently. */
  readonly seed: number;
  /** True once the person has let go: the cards come down and gather. */
  readonly gathering: boolean;
  /**
   * True once the person has let go before the whirl was complete: the rest
   * plays at `VORTEX_HURRY_RATE` times the speed before the cards come down.
   */
  readonly hurried: boolean;
  /** A small pre-rendered back for cards in the air. */
  readonly backUrl?: string;
}

function CardBack({ backUrl }: { readonly backUrl?: string }) {
  return backUrl ? (
    // A static export serves files as they are; next/image adds nothing.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="table-vortex__back"
      src={backUrl}
      alt=""
      draggable={false}
      decoding="sync"
    />
  ) : (
    <ProceduralBack label="" />
  );
}

/** A knock as each wave sets off, then the wind's shaking until let go. */
const KICK_MS = 260;
const GALE_MS = 200;

/** Timing the stylesheet reads, from the one source in `tableVortex.ts`. */
function timingStyle(): CSSProperties {
  const windFromMs = ZOOM_START_MS + ZOOM_MS * WIND_FROM_ZOOM_SHARE;
  const shake = [
    ...VORTEX_WAVES.map(
      (wave) => `vortex-kick ${KICK_MS}ms linear ${wave.startMs}ms`,
    ),
    `vortex-gale ${GALE_MS}ms linear ${windFromMs}ms infinite`,
  ].join(", ");
  return {
    "--shake-animation": shake,
    "--vortex-x": VORTEX_CENTER.x,
    "--vortex-y": VORTEX_CENTER.y,
    "--arrive-duration": `${STAR_ARRIVE_MS}ms`,
    "--arrive-turn": `${STAR_ARRIVE_TURN_DEG}deg`,
    "--start-reach": STAR_START_REACH,
    "--zoom-delay": `${ZOOM_START_MS}ms`,
    "--zoom-duration": `${ZOOM_MS}ms`,
    "--zoom-from": ZOOM_FROM_SCALE,
    "--turn-duration": `${STAR_TURN_MS}ms`,
    "--wind-delay": `${windFromMs}ms`,
    "--scrap-duration": `${WIND_SCRAP_MS}ms`,
    "--afterimage-step": AFTERIMAGES.step,
  } as CSSProperties;
}

function starStyle(star: VortexStar): CSSProperties {
  return {
    "--angle": `${star.angle}deg`,
    "--radius": star.radius,
    "--arrive-delay": `${star.arriveMs}ms`,
    "--turn-delay": `${star.turnMs}ms`,
    "--card-scale": star.cardScale,
    "--tilt": `${star.tilt}deg`,
    "--narrow": star.narrow,
    "--twinkle-duration": `${star.twinkleMs}ms`,
    "--twinkle-delay": `${star.twinkleDelayMs}ms`,
  } as CSSProperties;
}

/** One star on its way in, and the card it turns into. */
function StarCard({
  star,
  order,
  backUrl,
}: {
  readonly star: VortexStar;
  readonly order: number;
  readonly backUrl?: string;
}) {
  return (
    <span className="table-vortex__slot" style={starStyle(star)}>
      <span className="table-vortex__reach">
        <span className="table-vortex__star">
          <span className="table-vortex__tail" />
          <span className="table-vortex__spark" />
        </span>
        <span className="table-vortex__card" data-heap-from={order}>
          <span className="table-vortex__unfold">
            {Array.from({ length: star.afterimages }, (_, index) => (
              <span
                key={index}
                className="table-vortex__ghost"
                style={
                  {
                    "--behind": index + 1,
                    "--fade": (
                      1 -
                      (index + 1) / (star.afterimages + 1)
                    ).toFixed(2),
                  } as CSSProperties
                }
              >
                <CardBack backUrl={backUrl} />
              </span>
            ))}
            <CardBack backUrl={backUrl} />
            <span className="table-vortex__sheen" />
          </span>
        </span>
      </span>
    </span>
  );
}

/**
 * Gold stars spiralling in from every side of the page in waves and
 * whirling round, seen from above, then turning one by one into cards as
 * the view closes in and a wind blows out of the page. Letting go stops the
 * whirl: every card floats down flat onto the middle of the table, then they
 * gather in a loose heap where the wheel opens; see ADR 0017.
 */
export function TableVortex({
  seed,
  gathering,
  hurried,
  backUrl,
}: TableVortexProps) {
  const stars = useMemo(() => vortexStars(seededRandom(seed)), [seed]);
  const scraps = useMemo(() => windScraps(seededRandom(seed + 2)), [seed]);
  const root = useRef<HTMLDivElement>(null);
  useHurry(root, hurried);
  useSettleStarts(root, gathering);

  return (
    <div
      ref={root}
      className="table-vortex"
      data-gathering={gathering || undefined}
      style={timingStyle()}
      aria-hidden="true"
    >
      <div className="table-vortex__shake">
        <span className="table-vortex__glow" />
        {VORTEX_WAVES.map((wave, index) => (
          <span
            key={wave.startMs}
            className="table-vortex__pulse"
            style={
              {
                "--pulse-delay": `${wave.startMs}ms`,
                "--pulse-reach": (
                  0.4 +
                  (0.6 * index) / (VORTEX_WAVES.length - 1)
                ).toFixed(2),
              } as CSSProperties
            }
          />
        ))}
        <div className="table-vortex__camera">
          {VORTEX_RINGS.map((ring, ringIndex) => (
            <div
              key={ring.radius}
              className="table-vortex__drift"
              style={
                {
                  "--drift": ring.drift,
                  "--drift-duration": `${ring.gustMs * 1.3}ms`,
                } as CSSProperties
              }
            >
              <div
                className="table-vortex__gust"
                style={
                  {
                    "--gust-duration": `${ring.gustMs}ms`,
                    "--gust-delay": `${-ringIndex * 700}ms`,
                  } as CSSProperties
                }
              >
                <div
                  className="table-vortex__spin"
                  style={{ "--turn": `${ring.turnMs}ms` } as CSSProperties}
                >
                  {stars.map((star, order) =>
                    star.ring === ringIndex ? (
                      <StarCard
                        key={order}
                        star={star}
                        order={order}
                        backUrl={backUrl}
                      />
                    ) : null,
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        {scraps.map((scrap, index) => (
          <span
            key={index}
            className="table-vortex__scrap-way"
            style={
              {
                "--scrap-angle": `${scrap.angle}deg`,
                "--scrap-size": scrap.size,
                "--scrap-delay": `${scrap.delayMs}ms`,
              } as CSSProperties
            }
          >
            <span className="table-vortex__scrap" />
          </span>
        ))}
      </div>
      {gathering && (
        <div className="table-vortex__settle">
          {stars.map((star, order) => (
            <span
              key={order}
              className="table-vortex__heap-move"
              style={
                {
                  "--heap-shift-x": star.heapShiftX,
                  "--heap-shift-y": star.heapShiftY,
                } as CSSProperties
              }
            >
              <span
                className="table-vortex__spot"
                data-settle-to={order}
                style={
                  {
                    "--spot-x": star.spotX,
                    "--spot-y": star.spotY,
                  } as CSSProperties
                }
              >
                <span
                  className="table-vortex__laid"
                  style={
                    {
                      "--spot-roll": `${star.spotRoll}deg`,
                      "--heap-turn": `${star.heapTurn}deg`,
                    } as CSSProperties
                  }
                >
                  <CardBack backUrl={backUrl} />
                </span>
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Speeds every motion of the whirl up, from now on, when told to hurry. */
function useHurry(root: RefObject<HTMLDivElement | null>, hurried: boolean) {
  useLayoutEffect(() => {
    const host = root.current;
    if (!hurried || !host?.getAnimations) return;
    for (const animation of host.getAnimations({ subtree: true })) {
      animation.updatePlaybackRate(VORTEX_HURRY_RATE);
    }
  }, [root, hurried]);
}

/**
 * How far `element` is turned on screen: its own turn and every turn above
 * it, up to (not including) `top`.
 */
function turnOnScreen(element: HTMLElement, top: HTMLElement): number {
  let turned = 0;
  for (
    let part: HTMLElement | null = element;
    part && part !== top;
    part = part.parentElement
  ) {
    turned += rotationOf(getComputedStyle(part).transform);
  }
  return turned;
}

/**
 * Each card comes down from where it is when the deck is let go: one
 * measurement per card, written before the first paint, so the keyframes run
 * from there without a jump.
 */
function useSettleStarts(
  root: RefObject<HTMLDivElement | null>,
  gathering: boolean,
) {
  useLayoutEffect(() => {
    const host = root.current;
    if (!gathering || !host) return;
    const table = host.getBoundingClientRect();
    if (table.width === 0) return;
    // In percent of the table's width, from its middle: the spot's own units.
    const unit = table.width / 100;
    for (const spot of host.querySelectorAll<HTMLElement>("[data-settle-to]")) {
      const from = host.querySelector<HTMLElement>(
        `[data-heap-from="${spot.dataset.settleTo}"]`,
      );
      if (!from) continue;
      const box = from.getBoundingClientRect();
      // The narrower side of an upright, turned or edge-on card.
      const width = Math.min(box.width, box.height / 1.5);
      const laid = spot.firstElementChild as HTMLElement | null;
      spot.style.setProperty(
        "--from-x",
        String(
          (box.left + box.width / 2 - table.left - table.width / 2) / unit,
        ),
      );
      spot.style.setProperty(
        "--from-y",
        String(
          (box.top + box.height / 2 - table.top - table.height / 2) / unit,
        ),
      );
      spot.style.setProperty(
        "--from-scale",
        String(width / Math.max(1, laid?.offsetWidth ?? 1)),
      );
      // It comes down turning the short way to where it lies.
      const lies = Number.parseFloat(
        getComputedStyle(spot).getPropertyValue("--spot-roll"),
      );
      spot.style.setProperty(
        "--from-turn",
        `${shortestTurn(turnOnScreen(from, host) - (Number.isFinite(lies) ? lies : 0))}deg`,
      );
    }
  }, [root, gathering]);
}
