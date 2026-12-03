"use client";

import { useCallback, useEffect, useState } from "react";
import {
  samePlace,
  type BookPlace,
} from "@/presentation/components/book/bookPlace";

/**
 * Longest a press waits for its page to be printed on the leaf. A slow
 * page turns on a blank leaf rather than keep the reader waiting.
 */
export const PRINT_WAIT_MS = 600;

interface TurnOncePrintedOptions {
  /** The place whose copy is ready for the leaf, if any. */
  readonly printed: BookPlace | undefined;
  readonly turnTo: (place: BookPlace) => void;
}

/**
 * Turns to a place once a copy of it is ready to print on the leaf, so a
 * single press (a tab) turns a printed page as a lit contents entry does.
 * The caller lays the page out (lights it) when asking.
 */
export function useTurnOncePrinted({
  printed,
  turnTo,
}: TurnOncePrintedOptions): (place: BookPlace) => void {
  const [awaited, setAwaited] = useState<BookPlace>();
  const ready =
    awaited !== undefined &&
    printed !== undefined &&
    samePlace(printed, awaited);

  useEffect(() => {
    if (!awaited) return;
    const go = () => {
      setAwaited(undefined);
      turnTo(awaited);
    };
    if (ready) {
      go();
      return;
    }
    const timer = setTimeout(go, PRINT_WAIT_MS);
    return () => clearTimeout(timer);
  }, [awaited, ready, turnTo]);

  return useCallback((place: BookPlace) => setAwaited(place), []);
}
