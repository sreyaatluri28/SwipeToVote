import { useRef, useState, type ReactNode } from "react";
import "./PullToResults.css";

type Props = {
  children: ReactNode;
  onOpenResults: () => void;
  disabled?: boolean;
};

const TRIGGER = 72;

export default function PullToResults({ children, onOpenResults, disabled }: Props) {
  const [pull, setPull] = useState(0);
  const startY = useRef<number | null>(null);
  const pulling = useRef(false);

  const progress = Math.min(pull / TRIGGER, 1);

  return (
    <div
      className="pull-shell"
      onPointerDown={(e) => {
        if (disabled || e.clientY > 100) return;
        startY.current = e.clientY;
        pulling.current = true;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!pulling.current || startY.current === null) return;
        const delta = Math.max(0, e.clientY - startY.current);
        setPull(delta * 0.85);
      }}
      onPointerUp={() => {
        if (pull >= TRIGGER) onOpenResults();
        setPull(0);
        startY.current = null;
        pulling.current = false;
      }}
      onPointerCancel={() => {
        setPull(0);
        startY.current = null;
        pulling.current = false;
      }}
    >
      <div
        className="pull-indicator"
        style={{
          height: pull > 0 ? pull : 0,
          opacity: progress,
        }}
        aria-hidden
      >
        <span className={`pull-chevron ${progress >= 1 ? "ready" : ""}`}>↓</span>
        <span className="pull-text">
          {progress >= 1 ? "Release for results" : "Pull down for results"}
        </span>
      </div>
      <div
        className="pull-content"
        style={{ transform: pull > 0 ? `translateY(${pull}px)` : undefined }}
      >
        {children}
      </div>
    </div>
  );
}
