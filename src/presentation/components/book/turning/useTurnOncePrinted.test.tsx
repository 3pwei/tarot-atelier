import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CODEX,
  RECORDS,
  type BookPlace,
} from "@/presentation/components/book/bookPlace";
import {
  PRINT_WAIT_MS,
  useTurnOncePrinted,
} from "@/presentation/components/book/turning/useTurnOncePrinted";

function setUp(printed?: BookPlace) {
  const turnTo = vi.fn();
  const hook = renderHook(
    ({ printed }: { printed: BookPlace | undefined }) =>
      useTurnOncePrinted({ printed, turnTo }),
    { initialProps: { printed } },
  );
  return { turnTo, hook };
}

describe("turning once the page is printed", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("waits for the page's copy, then turns", () => {
    const { turnTo, hook } = setUp();
    act(() => hook.result.current(CODEX));
    expect(turnTo).not.toHaveBeenCalled();

    hook.rerender({ printed: CODEX });
    expect(turnTo).toHaveBeenCalledExactlyOnceWith(CODEX);
  });

  it("turns at once when the copy is already there", () => {
    const { turnTo, hook } = setUp(CODEX);
    act(() => hook.result.current(CODEX));
    expect(turnTo).toHaveBeenCalledExactlyOnceWith(CODEX);
  });

  it("does not take another page's copy for the one asked for", () => {
    const { turnTo, hook } = setUp(RECORDS);
    act(() => hook.result.current(CODEX));
    expect(turnTo).not.toHaveBeenCalled();
  });

  it("turns anyway, blank, when the copy is slow", () => {
    const { turnTo, hook } = setUp();
    act(() => hook.result.current(CODEX));
    act(() => vi.advanceTimersByTime(PRINT_WAIT_MS - 1));
    expect(turnTo).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(turnTo).toHaveBeenCalledExactlyOnceWith(CODEX);
  });
});
