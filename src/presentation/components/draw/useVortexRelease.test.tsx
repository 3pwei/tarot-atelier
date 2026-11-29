import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  releaseDelayMs,
  VORTEX_COMPLETE_MS,
} from "@/presentation/components/draw/tableVortex";
import { useVortexRelease } from "@/presentation/components/draw/useVortexRelease";
import type { MotionMode } from "@/presentation/components/draw/useMotionMode";

function setUp(motionMode: MotionMode = "animated") {
  const scheduled: { run: () => void; ms: number; cancelled: boolean }[] = [];
  const onHold = vi.fn();
  const onRelease = vi.fn();
  const { result, unmount } = renderHook(() =>
    useVortexRelease({
      motionMode,
      onHold,
      onRelease,
      schedule: (run, ms) => {
        const entry = { run, ms, cancelled: false };
        scheduled.push(entry);
        return () => {
          entry.cancelled = true;
        };
      },
    }),
  );
  return { result, unmount, scheduled, onHold, onRelease };
}

describe("useVortexRelease", () => {
  it("lets the cards come down at once when held until the whirl is complete", () => {
    const { result, onRelease, scheduled } = setUp();
    act(() => result.current.hold());
    act(() => result.current.release(VORTEX_COMPLETE_MS));

    expect(onRelease).toHaveBeenCalledOnce();
    expect(scheduled).toHaveLength(0);
    expect(result.current.hurried).toBe(false);
  });

  it("hurries the rest of the whirl when let go early, then lets the cards come down", () => {
    const { result, onRelease, scheduled } = setUp();
    act(() => result.current.hold());
    act(() => result.current.release(1_000));

    expect(result.current.hurried).toBe(true);
    expect(onRelease).not.toHaveBeenCalled();
    expect(scheduled[0]!.ms).toBe(releaseDelayMs(1_000));

    act(() => scheduled[0]!.run());
    expect(onRelease).toHaveBeenCalledOnce();
  });

  it("plays the whole whirl, sped up, for a quick tap", () => {
    const { result, scheduled } = setUp();
    act(() => {
      result.current.hold();
      result.current.release(0);
    });

    expect(result.current.hurried).toBe(true);
    expect(scheduled[0]!.ms).toBe(releaseDelayMs(0));
  });

  it("does not wait for a whirl when motion is reduced", () => {
    const { result, onRelease, scheduled } = setUp("reduced");
    act(() => result.current.hold());
    act(() => result.current.release(0));

    expect(onRelease).toHaveBeenCalledOnce();
    expect(scheduled).toHaveLength(0);
    expect(result.current.hurried).toBe(false);
  });

  it("ignores a second press or release while the hurried whirl finishes", () => {
    const { result, onHold, onRelease, scheduled } = setUp();
    act(() => result.current.hold());
    act(() => result.current.release(0));
    act(() => result.current.hold());
    act(() => result.current.release(0));

    expect(onHold).toHaveBeenCalledTimes(2);
    expect(scheduled).toHaveLength(1);
    expect(scheduled[0]!.cancelled).toBe(false);
    expect(result.current.hurried).toBe(true);
    act(() => scheduled[0]!.run());
    expect(onRelease).toHaveBeenCalledOnce();
  });

  it("cancels a waiting release when the table goes away", () => {
    const { result, unmount, scheduled } = setUp();
    act(() => result.current.hold());
    act(() => result.current.release(0));
    unmount();

    expect(scheduled[0]!.cancelled).toBe(true);
  });
});
