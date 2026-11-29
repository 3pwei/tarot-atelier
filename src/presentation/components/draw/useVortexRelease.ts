"use client";

import { useEffect, useRef, useState } from "react";
import { releaseDelayMs } from "@/presentation/components/draw/tableVortex";
import type { MotionMode } from "@/presentation/components/draw/useMotionMode";

function scheduleTimeout(run: () => void, ms: number): () => void {
  const id = setTimeout(run, ms);
  return () => clearTimeout(id);
}

interface VortexReleaseOptions {
  readonly motionMode: MotionMode;
  /** The deck is held: the stars start to gather. */
  readonly onHold: () => void;
  /** The cards come down and gather into the heap. */
  readonly onRelease: () => void;
  readonly schedule?: (run: () => void, ms: number) => () => void;
}

/**
 * Letting go before the whirl is complete does not cut it short: the rest
 * plays faster (`hurried`), and only then do the cards come down. A quick
 * tap therefore shows the whole whirl, sped up. With reduced motion there is
 * no whirl to wait for.
 */
export function useVortexRelease({
  motionMode,
  onHold,
  onRelease,
  schedule = scheduleTimeout,
}: VortexReleaseOptions) {
  const [hurried, setHurried] = useState(false);
  const pending = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => pending.current?.(), []);

  function hold() {
    if (!pending.current) setHurried(false);
    onHold();
  }

  function release(heldMs: number) {
    if (pending.current) return;
    const delay = motionMode === "reduced" ? 0 : releaseDelayMs(heldMs);
    if (delay === 0) {
      onRelease();
      return;
    }
    setHurried(true);
    pending.current = schedule(() => {
      pending.current = undefined;
      onRelease();
    }, delay);
  }

  return { hold, release, hurried };
}
