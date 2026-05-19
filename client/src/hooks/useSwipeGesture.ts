import { useCallback, useRef, useState } from "react";

const THRESHOLD = 88;
const VELOCITY_THRESHOLD = 0.45;
const ROTATION = 0.065;
const MAX_DRAG_Y = 48;

export type SwipeChoice = "yes" | "no";

type Offset = { x: number; y: number };

export function useSwipeGesture(onCommit: (choice: SwipeChoice) => void, enabled: boolean) {
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const [exiting, setExiting] = useState<SwipeChoice | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const startRef = useRef<Offset | null>(null);
  const lastRef = useRef<{ x: number; t: number } | null>(null);
  const velocityRef = useRef(0);

  const reset = useCallback(() => {
    setOffset({ x: 0, y: 0 });
    startRef.current = null;
    lastRef.current = null;
    velocityRef.current = 0;
    setIsDragging(false);
  }, []);

  const flyOut = useCallback(
    (choice: SwipeChoice) => {
      if (exiting) return;
      setExiting(choice);
      setIsDragging(false);
      const dir = choice === "yes" ? 1 : -1;
      setOffset({ x: dir * 520, y: offset.y * 0.5 });
      window.setTimeout(() => onCommit(choice), 320);
    },
    [exiting, offset.y, onCommit]
  );

  const trigger = useCallback(
    (choice: SwipeChoice) => {
      if (!enabled || exiting) return;
      flyOut(choice);
    },
    [enabled, exiting, flyOut]
  );

  const onPointerDown = useCallback(
    (clientX: number, clientY: number) => {
      if (!enabled || exiting) return;
      setIsDragging(true);
      startRef.current = { x: clientX - offset.x, y: clientY - offset.y };
      lastRef.current = { x: clientX, t: performance.now() };
    },
    [enabled, exiting, offset.x, offset.y]
  );

  const onPointerMove = useCallback(
    (clientX: number, clientY: number) => {
      if (!startRef.current || !enabled || exiting) return;
      const now = performance.now();
      if (lastRef.current) {
        const dt = now - lastRef.current.t;
        if (dt > 0) {
          velocityRef.current = (clientX - lastRef.current.x) / dt;
        }
      }
      lastRef.current = { x: clientX, t: now };

      const rawY = (clientY - startRef.current.y) * 0.28;
      setOffset({
        x: clientX - startRef.current.x,
        y: Math.max(-MAX_DRAG_Y, Math.min(MAX_DRAG_Y, rawY)),
      });
    },
    [enabled, exiting]
  );

  const onPointerUp = useCallback(() => {
    if (!enabled || exiting) return;
    setIsDragging(false);
    const vx = velocityRef.current;
    const x = offset.x;

    if (x > THRESHOLD || vx > VELOCITY_THRESHOLD) {
      flyOut("yes");
      return;
    }
    if (x < -THRESHOLD || vx < -VELOCITY_THRESHOLD) {
      flyOut("no");
      return;
    }
    reset();
  }, [enabled, exiting, offset.x, flyOut, reset]);

  const progress = Math.min(Math.abs(offset.x) / THRESHOLD, 1);
  const tilt = offset.x * ROTATION;
  const choiceHint: SwipeChoice | null =
    offset.x > 12 ? "yes" : offset.x < -12 ? "no" : null;

  return {
    offset,
    exiting,
    isDragging,
    progress,
    tilt,
    choiceHint,
    THRESHOLD,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    reset,
    trigger,
  };
}
