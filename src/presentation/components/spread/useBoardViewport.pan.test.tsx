import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it } from "vitest";
import {
  useBoardViewport,
  viewTransform,
} from "@/presentation/components/spread/useBoardViewport";

const WIDTH = 600;
const HEIGHT = 400;

function Table({
  positionsMove = false,
}: {
  readonly positionsMove?: boolean;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const viewport = useBoardViewport(frame, canvas);
  return (
    <>
      <button type="button" onClick={viewport.zoomIn}>
        zoom in
      </button>
      <div
        ref={(element) => {
          frame.current = element;
          if (!element) return;
          Object.defineProperty(element, "clientWidth", { value: WIDTH });
          Object.defineProperty(element, "clientHeight", { value: HEIGHT });
        }}
        data-testid="frame"
        data-view={viewTransform(viewport.view)}
        {...viewport.gestureHandlers({ canPan: true, positionsMove })}
      >
        <div
          ref={canvas}
          data-testid="canvas"
          style={{ transform: viewTransform(viewport.view) }}
        >
          <div data-slot data-testid="position" />
        </div>
      </div>
    </>
  );
}

const nextFrame = () =>
  act(() => new Promise<void>((done) => requestAnimationFrame(() => done())));

describe("panning a zoomed table", () => {
  it("moves the canvas frame by frame and commits the view once on release", async () => {
    render(<Table />);
    fireEvent.click(screen.getByRole("button", { name: "zoom in" }));
    const frame = screen.getByTestId("frame");
    const canvas = screen.getByTestId("canvas");
    const committed = frame.dataset.view;
    expect(canvas.style.transform).toBe(committed);

    fireEvent.pointerDown(frame, { pointerId: 1, clientX: 300, clientY: 200 });
    fireEvent.pointerMove(frame, { pointerId: 1, clientX: 260, clientY: 170 });
    await nextFrame();

    // The canvas has moved; the table has not re-rendered.
    expect(canvas.style.transform).not.toBe(committed);
    expect(frame.dataset.view).toBe(committed);
    const moved = canvas.style.transform;

    fireEvent.pointerUp(frame, { pointerId: 1, clientX: 260, clientY: 170 });
    expect(frame.dataset.view).toBe(moved);
    expect(canvas.style.transform).toBe(moved);
  });
});

describe("pinching over a position", () => {
  const scaleOf = (transform: string | undefined) =>
    Number(/scale\(([0-9.]+)\)/u.exec(transform ?? "")?.[1] ?? "1");

  async function pinchFrom(start: HTMLElement, frame: HTMLElement) {
    fireEvent.pointerDown(start, { pointerId: 1, clientX: 280, clientY: 200 });
    fireEvent.pointerDown(frame, { pointerId: 2, clientX: 320, clientY: 200 });
    fireEvent.pointerMove(frame, { pointerId: 1, clientX: 200, clientY: 200 });
    fireEvent.pointerMove(frame, { pointerId: 2, clientX: 400, clientY: 200 });
    await nextFrame();
    fireEvent.pointerUp(frame, { pointerId: 1 });
    fireEvent.pointerUp(frame, { pointerId: 2 });
  }

  it("zooms the table in play, even when a finger starts on a position", async () => {
    render(<Table />);
    const frame = screen.getByTestId("frame");
    await pinchFrom(screen.getByTestId("position"), frame);
    expect(scaleOf(frame.dataset.view)).toBeGreaterThan(1);
  });

  it("leaves a lone finger on a position to the position, never panning", async () => {
    render(<Table />);
    fireEvent.click(screen.getByRole("button", { name: "zoom in" }));
    const frame = screen.getByTestId("frame");
    const committed = frame.dataset.view;
    const position = screen.getByTestId("position");

    fireEvent.pointerDown(position, {
      pointerId: 1,
      clientX: 300,
      clientY: 200,
    });
    fireEvent.pointerMove(frame, { pointerId: 1, clientX: 250, clientY: 160 });
    await nextFrame();
    fireEvent.pointerUp(frame, { pointerId: 1 });

    expect(frame.dataset.view).toBe(committed);
  });

  it("leaves positions to their own moves while arranging", async () => {
    render(<Table positionsMove />);
    const frame = screen.getByTestId("frame");
    await pinchFrom(screen.getByTestId("position"), frame);
    expect(scaleOf(frame.dataset.view)).toBe(1);
  });
});
