"use client";

import { useEffect, useState, type RefObject } from "react";
import { slotNameRoomCqw } from "@/presentation/components/spread/boardGeometry";

/**
 * Room a short name takes under its card on this board, in board `cqw`. It
 * changes with the board's width and the reader's font size, so it is read
 * whenever the board is laid out again.
 */
export function useSlotNameRoom(board: RefObject<HTMLElement | null>): number {
  const [room, setRoom] = useState(0);
  useEffect(() => {
    const element = board.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const remPx = Number.parseFloat(
        getComputedStyle(document.documentElement).fontSize,
      );
      setRoom(slotNameRoomCqw(element.clientWidth, remPx));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [board]);
  return room;
}
