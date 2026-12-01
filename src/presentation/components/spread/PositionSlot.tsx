"use client";

import { shownName } from "@/presentation/components/spread/boardGeometry";
import {
  useId,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import type { SpreadPosition, TablePoint } from "@/domain/spread/types";
import { angleLabel } from "@/presentation/components/spread/useSlotPreview";
import { useSlotGestures } from "@/presentation/components/spread/useSlotGestures";
import { positionSummary } from "@/presentation/components/spread/positionLabels";

export const KEY_STEP = 0.01;
export const KEY_STEP_LARGE = 0.05;
/** `[` and `]` fine-tune; a tap on a rotate button turns a bigger step. */
export const ROTATE_STEP = 15;
export const ROTATE_BUTTON_STEP = 45;

/** Arrow keys and the numeric keypad (with or without Num Lock). */
const KEY_DIRECTIONS: Readonly<Record<string, TablePoint>> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  Numpad8: { x: 0, y: -1 },
  Numpad2: { x: 0, y: 1 },
  Numpad4: { x: -1, y: 0 },
  Numpad6: { x: 1, y: 0 },
  Numpad7: { x: -1, y: -1 },
  Numpad9: { x: 1, y: -1 },
  Numpad1: { x: -1, y: 1 },
  Numpad3: { x: 1, y: 1 },
};

export function keyDirection(
  event: Pick<KeyboardEvent, "key" | "code">,
): TablePoint | undefined {
  return KEY_DIRECTIONS[event.code] ?? KEY_DIRECTIONS[event.key];
}

interface PositionSlotProps {
  readonly position: SpreadPosition;
  readonly selected: boolean;
  /** The position may be moved and rotated (arrange mode, nothing in flight). */
  readonly arrangeable: boolean;
  /** Its dealt cards lie on the table, not still on their way. */
  readonly settled: boolean;
  readonly field: RefObject<HTMLElement | null>;
  readonly onSelect: (positionId: string) => void;
  readonly onMove: (positionId: string, point: TablePoint) => void;
  readonly onNudge: (positionId: string, delta: TablePoint) => void;
  readonly onRotate: (positionId: string, degrees: number) => void;
  readonly children?: ReactNode;
}

/** A clockwise turning arrow, drawn to read at small sizes. */
export function RotateIcon({
  direction = "clockwise",
}: {
  readonly direction?: "clockwise" | "counterclockwise";
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      aria-hidden="true"
      focusable="false"
      style={
        direction === "counterclockwise"
          ? { transform: "scaleX(-1)" }
          : undefined
      }
    >
      <path
        d="M19 12a7 7 0 1 1-2.05-4.95"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M20.5 3.5v5.5H15z" fill="currentColor" />
    </svg>
  );
}

function percent(value: number): number {
  return Math.round(value * 100);
}

export function PositionSlot({
  position,
  selected,
  arrangeable,
  settled,
  field,
  onSelect,
  onMove,
  onNudge,
  onRotate,
  children,
}: PositionSlotProps) {
  const hintId = useId();
  const slotRef = useRef<HTMLDivElement>(null);
  const turnByStep = () =>
    onRotate(position.id, position.rotation + ROTATE_BUTTON_STEP);
  const gestures = useSlotGestures({
    position,
    arrangeable,
    field,
    slot: slotRef,
    onMove,
    onRotate,
    onHandleTap: turnByStep,
  });

  const question = position.question.trim();
  const hasCards = Boolean(position.drawResult);
  const style = {
    "--x": position.x,
    "--y": position.y,
    "--rot": `${position.rotation}deg`,
  } as CSSProperties;

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!arrangeable) return;
    const direction = keyDirection(event);
    if (direction) {
      event.preventDefault();
      const step = event.shiftKey ? KEY_STEP_LARGE : KEY_STEP;
      onNudge(position.id, { x: direction.x * step, y: direction.y * step });
      return;
    }
    if (event.key === "[" || event.key === "]") {
      event.preventDefault();
      const delta = event.key === "[" ? -ROTATE_STEP : ROTATE_STEP;
      onRotate(position.id, position.rotation + delta);
    }
  }

  const name = shownName(position);

  return (
    <div
      ref={slotRef}
      className="spread-slot"
      style={style}
      data-slot={position.id}
      data-index={position.index}
      data-selected={selected || undefined}
      data-missing-question={question.length === 0 || undefined}
      data-arrangeable={arrangeable || undefined}
      data-settled={settled || undefined}
      data-rotating={gestures.rotating || undefined}
      onPointerDown={gestures.onSlotPointerDown}
      onClickCapture={gestures.onClickCapture}
      // Holding still to rotate must not open the touch context menu.
      onContextMenu={(event) => event.preventDefault()}
      onClick={() => onSelect(position.id)}
      title={question || undefined}
    >
      <button
        type="button"
        className="spread-slot__handle"
        aria-pressed={selected}
        aria-describedby={hintId}
        aria-label={positionSummary(position)}
        onKeyDown={handleKeyDown}
      />
      {(selected || gestures.rotating) && arrangeable && (
        <button
          type="button"
          className="spread-slot__rotate"
          aria-label={`牌位 ${position.index} 順時針轉 ${ROTATE_BUTTON_STEP}°`}
          title={`拖曳旋轉，點一下轉 ${ROTATE_BUTTON_STEP}°`}
          onPointerDown={gestures.onHandlePointerDown}
          onClick={(event) => {
            event.stopPropagation();
            // Pointer taps are handled by the gesture; this is the keyboard.
            if (event.detail === 0) turnByStep();
          }}
        >
          <RotateIcon />
        </button>
      )}
      {gestures.rotating && (
        // The text lives in an attribute so a turn in progress can update it
        // without re-rendering the table (see useSlotPreview).
        <span
          className="spread-slot__angle"
          data-angle={angleLabel(position.rotation)}
          aria-hidden="true"
        />
      )}
      <span id={hintId} className="sr-only">
        {`位置：橫向 ${percent(position.x)}、縱向 ${percent(position.y)}（0–100），旋轉 ${position.rotation} 度。`}
        {arrangeable
          ? "方向鍵或數字鍵盤移動，Shift 加大步幅；[ 與 ] 旋轉；Enter 編輯。觸控或滑鼠：拖曳移動，長按後拖曳旋轉。"
          : "Enter 編輯問題。要移動或旋轉，請先按「編輯牌陣」。"}
      </span>
      {/* The frame stays under the cards, so dealing never empties the table.
          Its number is a watermark; the handle carries it for screen readers. */}
      <div className="spread-slot__frame" aria-hidden="true">
        <span className="spread-slot__number">{position.index}</span>
      </div>
      {name && (
        <span className="spread-slot__name" aria-hidden="true">
          {name}
        </span>
      )}
      {hasCards && <div className="spread-slot__cards">{children}</div>}
    </div>
  );
}
