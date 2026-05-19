import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Item } from "../types";
import { useSwipeGesture, type SwipeChoice } from "../hooks/useSwipeGesture";
import "./SwipeCard.css";

type Props = {
  item: Item;
  onVote: (choice: SwipeChoice) => void;
  isTop: boolean;
  triggerVote?: SwipeChoice | null;
  onTriggerConsumed?: () => void;
};

export default function SwipeCard({
  item,
  onVote,
  isTop,
  triggerVote,
  onTriggerConsumed,
}: Props) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const gesture = useSwipeGesture(onVote, isTop);
  const lastTrigger = useRef<string | null>(null);

  useEffect(() => {
    if (!isTop || !triggerVote) return;
    const key = `${item.id}-${triggerVote}`;
    if (lastTrigger.current === key) return;
    lastTrigger.current = key;
    gesture.trigger(triggerVote);
    onTriggerConsumed?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fire once per triggerVote
  }, [triggerVote, isTop, item.id]);

  const { offset, exiting, isDragging, progress, tilt, choiceHint } = gesture;

  const transform = exiting
    ? `translate3d(${offset.x}px, ${offset.y}px, 0) rotate(${tilt}deg) scale(0.94)`
    : `translate3d(${offset.x}px, ${offset.y}px, 0) rotate(${tilt}deg)`;

  const handlePointerDown = (e: PointerEvent<HTMLElement>) => {
    if (!isTop || exiting) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.onPointerDown(e.clientX, e.clientY);
  };

  return (
    <article
      className={`swipe-card ${isTop ? "top" : "behind"} ${exiting ? `exit-${exiting}` : ""} ${
        isDragging ? "dragging" : ""
      }`}
      style={{
        transform: isTop ? transform : undefined,
        ["--yes-tint" as string]: offset.x > 0 ? progress : 0,
        ["--no-tint" as string]: offset.x < 0 ? progress : 0,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={(e) => gesture.onPointerMove(e.clientX, e.clientY)}
      onPointerUp={gesture.onPointerUp}
      onPointerCancel={gesture.reset}
    >
      <div className="card-image-wrap">
        <div className={`card-shimmer ${imgLoaded ? "loaded" : ""}`} aria-hidden />
        {!imgError ? (
          <img
            src={item.imageUrl}
            alt=""
            width={390}
            height={488}
            loading={isTop ? "eager" : "lazy"}
            decoding="async"
            draggable={false}
            className={imgLoaded ? "loaded" : ""}
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="card-image-fallback">
            <span className="fallback-icon">🍜</span>
            <span className="fallback-text">Street Bites</span>
          </div>
        )}
        <div className="card-scrim" />
        <div className="tint yes-tint" />
        <div className="tint no-tint" />
        <div
          className={`stamp yes-stamp ${choiceHint === "yes" ? "visible" : ""}`}
          style={{ opacity: offset.x > 0 ? progress : 0 }}
        >
          <span>TRY IT</span>
        </div>
        <div
          className={`stamp no-stamp ${choiceHint === "no" ? "visible" : ""}`}
          style={{ opacity: offset.x < 0 ? progress : 0 }}
        >
          <span>PASS</span>
        </div>
        {isTop && (
          <div className="threshold-pips" aria-hidden>
            {Array.from({ length: 5 }).map((_, i) => (
              <span
                key={i}
                className={progress * 5 > i ? (offset.x >= 0 ? "yes" : "no") : ""}
              />
            ))}
          </div>
        )}
      </div>

      <div className="card-body">
        <p className="card-tag">Street food</p>
        <h2>{item.label}</h2>
        <p className="card-desc">{item.description}</p>
      </div>

      {isTop && (
        <div className="threshold-bar" aria-hidden>
          <div
            className={`threshold-fill ${offset.x >= 0 ? "yes" : "no"}`}
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      )}
    </article>
  );
}
