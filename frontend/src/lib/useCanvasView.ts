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
 *
 * `fitScale` (SCHEMA-FROZEN-REQ-20260825-S9B §4.2, D5): the caller
 * (GraphCanvas) measures its own real container against the layout's
 * `layoutBounds()` and passes the scale that would fit the WHOLE graph in
 * the viewport. Used two ways: (1) the zoom-out FLOOR becomes
 * `min(MIN_SCALE, fitScale)` — with a large vault the fixed 0.5 floor made
 * "zoom out to see everything" impossible (SMOKE-1: a needed 0.22 fit
 * clamped up to 0.5); (2) the view snaps to whatever `fitScale` reports
 * for as long as the user hasn't touched pan/zoom yet — the initial value
 * arrives before regions/container settle into their final size, so a
 * one-shot snap froze a transient, too-large scale (a Comandos region that
 * opened below the fold). Re-snapping on every recompute until a real
 * pan/zoom/keyboard-nav interaction fixes that without ever undoing the
 * user's own view once they've touched it.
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

/** The zoom-out floor: never above `MIN_SCALE`, but drops to `fitScale`
 *  when a larger graph needs more room than `MIN_SCALE` alone allows (D5). */
export function computeScaleFloor(fitScale: number | undefined): number {
  return Math.min(MIN_SCALE, fitScale ?? MIN_SCALE);
}

export function useCanvasView(fitScale?: number): UseCanvasViewResult {
  const [view, setView] = useState<CanvasView>({ x: 0, y: 0, scale: 1 });
  const panOrigin = useRef<{ pointerX: number; pointerY: number; viewX: number; viewY: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  // Flips true on the user's first real pan/zoom/keyboard-nav — never
  // reset — so the fitScale snap effect below stops re-applying itself.
  const userInteracted = useRef(false);
  const markInteracted = useCallback(() => {
    userInteracted.current = true;
  }, []);
  const floor = computeScaleFloor(fitScale);
  const prefersReducedMotion =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

  const clamp = useCallback((scale: number) => Math.min(MAX_SCALE, Math.max(floor, scale)), [floor]);

  // Snap to the fitted scale on every recompute while the user hasn't
  // interacted yet — the initial open frames the whole graph (D5), and a
  // later recompute (region positions settling, a window resize) keeps
  // reframing it. Once `markInteracted` fires, this stops for good.
  useEffect(() => {
    if (fitScale === undefined || userInteracted.current) return;
    setView({ x: 0, y: 0, scale: clamp(fitScale) });
  }, [fitScale, clamp]);

  useEffect(() => {
    const element = containerRef.current;
    if (element === null) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      markInteracted();
      setView((previous) => ({ ...previous, scale: clamp(previous.scale - Math.sign(event.deltaY) * ZOOM_STEP) }));
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [clamp, markInteracted]);

  const handleBackgroundPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget) return;
      if (typeof event.currentTarget.setPointerCapture === "function") {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      markInteracted();
      panOrigin.current = { pointerX: event.clientX, pointerY: event.clientY, viewX: view.x, viewY: view.y };
    },
    [view.x, view.y, markInteracted],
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

  const handleKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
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
          setView((previous) => ({ ...previous, scale: clamp(previous.scale + ZOOM_STEP) }));
          break;
        case "-":
          setView((previous) => ({ ...previous, scale: clamp(previous.scale - ZOOM_STEP) }));
          break;
        default:
          return;
      }
      markInteracted();
      event.preventDefault();
    },
    [clamp, markInteracted],
  );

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
