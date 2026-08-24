/**
 * useCanvasView — pan/zoom view state + pointer/wheel/keyboard handlers for
 * `GraphCanvas` (AC 11, 15, 16). Extracted from GraphCanvas (Phase 5 FIX 3)
 * to bring the component under `max_function_loc: 50`.
 *
 * Wheel is attached as a NON-passive native listener via `containerRef`
 * rather than React's `onWheel` prop: React 17+ attaches wheel listeners as
 * passive at the root, so `event.preventDefault()` inside a synthetic
 * `onWheel` handler is silently a no-op in a real browser — the console
 * warns and the page scrolls while the user is trying to zoom (Phase 5
 * FIX 4). jsdom's `fireEvent.wheel` cannot observe that distinction, which
 * is why the bug shipped green. Attaching manually with
 * `{ passive: false }` is the only way to actually stop the scroll.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, RefObject } from "react";

export interface CanvasView {
  x: number;
  y: number;
  scale: number;
}

export interface UseCanvasViewResult {
  view: CanvasView;
  containerRef: RefObject<HTMLDivElement>;
  prefersReducedMotion: boolean;
  handleBackgroundPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
  handleBackgroundPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  handleBackgroundPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => void;
  handleKeyDown: (event: ReactKeyboardEvent<HTMLDivElement>) => void;
}

const MIN_SCALE = 0.5;
const MAX_SCALE = 2.0;
const ZOOM_STEP = 0.1;
const PAN_STEP = 40;

function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

export function useCanvasView(): UseCanvasViewResult {
  const [view, setView] = useState<CanvasView>({ x: 0, y: 0, scale: 1 });
  const panOrigin = useRef<{ pointerX: number; pointerY: number; viewX: number; viewY: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

  useEffect(() => {
    const element = containerRef.current;
    if (element === null) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      setView((previous) => ({ ...previous, scale: clampScale(previous.scale - Math.sign(event.deltaY) * ZOOM_STEP) }));
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  const handleBackgroundPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget) return;
      if (typeof event.currentTarget.setPointerCapture === "function") {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      panOrigin.current = { pointerX: event.clientX, pointerY: event.clientY, viewX: view.x, viewY: view.y };
    },
    [view.x, view.y],
  );

  const handleBackgroundPointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const origin = panOrigin.current;
    if (origin === null) return;
    const dx = event.clientX - origin.pointerX;
    const dy = event.clientY - origin.pointerY;
    setView((previous) => ({ ...previous, x: origin.viewX + dx, y: origin.viewY + dy }));
  }, []);

  const handleBackgroundPointerUp = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    panOrigin.current = null;
    if (
      typeof event.currentTarget.hasPointerCapture === "function" &&
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  const handleKeyDown = useCallback((event: ReactKeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case "ArrowUp":
        setView((previous) => ({ ...previous, y: previous.y + PAN_STEP }));
        break;
      case "ArrowDown":
        setView((previous) => ({ ...previous, y: previous.y - PAN_STEP }));
        break;
      case "ArrowLeft":
        setView((previous) => ({ ...previous, x: previous.x + PAN_STEP }));
        break;
      case "ArrowRight":
        setView((previous) => ({ ...previous, x: previous.x - PAN_STEP }));
        break;
      case "+":
      case "=":
        setView((previous) => ({ ...previous, scale: clampScale(previous.scale + ZOOM_STEP) }));
        break;
      case "-":
        setView((previous) => ({ ...previous, scale: clampScale(previous.scale - ZOOM_STEP) }));
        break;
      default:
        return;
    }
    event.preventDefault();
  }, []);

  return {
    view,
    containerRef,
    prefersReducedMotion,
    handleBackgroundPointerDown,
    handleBackgroundPointerMove,
    handleBackgroundPointerUp,
    handleKeyDown,
  };
}
