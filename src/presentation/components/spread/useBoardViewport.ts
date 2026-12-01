"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import type { TablePoint } from "@/domain/spread/types";
import { createFrameCoalescer } from "@/presentation/components/spread/frameCoalescer";

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 2.5;
/** One press of a zoom button scales the table by this factor. */
export const ZOOM_STEP = 1.25;
/** Below this difference two scales count as the same. */
const SCALE_EPSILON = 1e-3;
const WHEEL_ZOOM_SENSITIVITY = 0.0025;

export interface BoardView {
  readonly scale: number;
  readonly x: number;
  readonly y: number;
}

const IDENTITY: BoardView = { scale: 1, x: 0, y: 0 };

/** The CSS transform that shows the table at `view`. */
export function viewTransform(view: BoardView): string {
  return `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
}

/** Keeps the zoomed table covering the viewport: no empty gutters. */
export function clampView(
  view: BoardView,
  width: number,
  height: number,
): BoardView {
  const scale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.scale));
  const clampAxis = (offset: number, size: number) =>
    Math.min(0, Math.max(size * (1 - scale), offset));
  return { scale, x: clampAxis(view.x, width), y: clampAxis(view.y, height) };
}

/** Zooms around `origin` (viewport pixels) so that point stays put. */
export function zoomAround(
  view: BoardView,
  nextScale: number,
  origin: TablePoint,
  width: number,
  height: number,
): BoardView {
  const scale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextScale));
  const ratio = scale / view.scale;
  return clampView(
    {
      scale,
      x: origin.x - (origin.x - view.x) * ratio,
      y: origin.y - (origin.y - view.y) * ratio,
    },
    width,
    height,
  );
}

/** Where the frame sits and how big it is, read once per gesture. */
interface FrameBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

interface Gesture {
  readonly pointers: Map<number, TablePoint>;
  /** Pointers that came down on a position: they pinch, but never pan alone. */
  readonly onPosition: Set<number>;
  /** Read when the gesture starts, so moves never force a layout. */
  readonly frame: FrameBox;
  startView: BoardView;
  startDistance: number;
  startCenter: TablePoint;
}

function centerOf(points: readonly TablePoint[]): TablePoint {
  const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), {
    x: 0,
    y: 0,
  });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

function distanceOf(points: readonly TablePoint[]): number {
  const [a, b] = points;
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
}

/**
 * Zoom and pan for the spread table. The view is presentation-only: position
 * coordinates are stored relative to the table and never change with it.
 */
export interface GestureOptions {
  /**
   * False while one finger belongs to something else, such as shuffling the
   * deck: a single pointer then leaves the view alone, and two still pinch.
   */
  readonly canPan: boolean;
  /**
   * True while arranging, when a press on a position moves or turns it: such
   * a press then never joins a pan or pinch. In play a finger on a position
   * still pinches with another, while a lone one stays a tap on it.
   */
  readonly positionsMove: boolean;
}

/**
 * `viewport` is the table's frame; `canvas` is what zooms and pans inside it.
 * During a pan or pinch the canvas moves directly, frame by frame, and the
 * view is committed to React once the last pointer lifts: re-rendering the
 * table on every move cost a long task per frame.
 */
export function useBoardViewport(
  viewport: RefObject<HTMLElement | null>,
  canvas: RefObject<HTMLElement | null>,
) {
  const [view, setView] = useState<BoardView>(IDENTITY);
  const gesture = useRef<Gesture | null>(null);
  const panUpdates = useRef(createFrameCoalescer());
  useEffect(() => () => panUpdates.current.cancel(), []);
  const latestView = useRef(view);
  useEffect(() => {
    latestView.current = view;
  }, [view]);

  const size = () => ({
    width: viewport.current?.clientWidth ?? 0,
    height: viewport.current?.clientHeight ?? 0,
  });

  // Trackpad pinches arrive as ctrl+wheel; plain wheel keeps scrolling the page.
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const origin = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
      setView((current) =>
        zoomAround(
          current,
          current.scale * Math.exp(-event.deltaY * WHEEL_ZOOM_SENSITIVITY),
          origin,
          element.clientWidth,
          element.clientHeight,
        ),
      );
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [viewport]);

  // Re-clamp when the viewport resizes (rotation, window resize).
  useEffect(() => {
    const element = viewport.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() =>
      setView((current) =>
        clampView(current, element.clientWidth, element.clientHeight),
      ),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [viewport]);

  const frameBox = (): FrameBox => {
    const element = viewport.current;
    const rect = element?.getBoundingClientRect();
    return {
      left: rect?.left ?? 0,
      top: rect?.top ?? 0,
      width: element?.clientWidth ?? 0,
      height: element?.clientHeight ?? 0,
    };
  };

  const localPoint = (
    event: ReactPointerEvent<HTMLElement>,
    frame: FrameBox,
  ): TablePoint => ({
    x: event.clientX - frame.left,
    y: event.clientY - frame.top,
  });

  /** Background gestures: one pointer pans a zoomed table, two pinch. */
  const pointerDown =
    ({ positionsMove }: GestureOptions) =>
    (event: ReactPointerEvent<HTMLElement>) => {
      const target = event.target instanceof Element ? event.target : null;
      // The deck handles its own gestures.
      if (target?.closest("[data-own-gesture]")) return;
      const onPosition = Boolean(target?.closest("[data-slot]"));
      if (onPosition && positionsMove) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const current = gesture.current ?? {
        pointers: new Map<number, TablePoint>(),
        onPosition: new Set<number>(),
        frame: frameBox(),
        startView: latestView.current,
        startDistance: 0,
        startCenter: { x: 0, y: 0 },
      };
      current.pointers.set(event.pointerId, localPoint(event, current.frame));
      if (onPosition) current.onPosition.add(event.pointerId);
      const points = [...current.pointers.values()];
      current.startView = latestView.current;
      current.startDistance = distanceOf(points);
      current.startCenter = centerOf(points);
      gesture.current = current;
    };

  const pointerMove =
    ({ canPan }: GestureOptions) =>
    (event: ReactPointerEvent<HTMLElement>) => {
      const current = gesture.current;
      if (!current?.pointers.has(event.pointerId)) return;
      current.pointers.set(event.pointerId, localPoint(event, current.frame));
      const points = [...current.pointers.values()];
      const center = centerOf(points);
      const { width, height } = current.frame;
      const { startView, startCenter } = current;
      const pinching = points.length >= 2 && current.startDistance > 0;
      const onPositionAlone =
        !pinching && current.onPosition.has(event.pointerId);
      if (onPositionAlone) return;
      if (!pinching && (!canPan || startView.scale <= MIN_ZOOM)) return;

      const base = pinching
        ? zoomAround(
            startView,
            startView.scale * (distanceOf(points) / current.startDistance),
            startCenter,
            width,
            height,
          )
        : startView;
      const next = clampView(
        {
          ...base,
          x: base.x + center.x - startCenter.x,
          y: base.y + center.y - startCenter.y,
        },
        width,
        height,
      );
      panUpdates.current.schedule(() => {
        latestView.current = next;
        canvas.current?.style.setProperty("transform", viewTransform(next));
      });
    };

  const onPointerEnd = (event: ReactPointerEvent<HTMLElement>) => {
    const current = gesture.current;
    if (!current) return;
    // Re-anchoring below reads the view, so apply the last move first.
    panUpdates.current.flush();
    current.pointers.delete(event.pointerId);
    current.onPosition.delete(event.pointerId);
    if (current.pointers.size === 0) {
      gesture.current = null;
      setView(latestView.current);
      return;
    }
    // Re-anchor so lifting one finger of a pinch does not jump.
    const points = [...current.pointers.values()];
    current.startView = latestView.current;
    current.startDistance = distanceOf(points);
    current.startCenter = centerOf(points);
  };

  /** Zooms around the middle of what is in view, as the zoom buttons do. */
  const zoomBy = (factor: number) => {
    const { width, height } = size();
    setView((current) =>
      zoomAround(
        current,
        current.scale * factor,
        { x: width / 2, y: height / 2 },
        width,
        height,
      ),
    );
  };

  return {
    view,
    zoomIn: () => zoomBy(ZOOM_STEP),
    zoomOut: () => zoomBy(1 / ZOOM_STEP),
    canZoomIn: view.scale < MAX_ZOOM - SCALE_EPSILON,
    canZoomOut: view.scale > MIN_ZOOM + SCALE_EPSILON,
    /** Handlers for the table's background, under the given options. */
    gestureHandlers: (options: GestureOptions) => ({
      onPointerDown: pointerDown(options),
      onPointerMove: pointerMove(options),
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
    }),
  };
}
