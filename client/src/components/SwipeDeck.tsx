import { useCallback, useEffect, useRef, useState } from "react";
import type { Item, VoteChoice } from "../types";
import { submitVote } from "../api";
import SwipeCard from "./SwipeCard";
import ProgressRing from "./ProgressRing";
import "./SwipeDeck.css";

type Props = {
  queue: Item[];
  votedCount: number;
  total: number;
  onVoted: (itemId: string, choice: VoteChoice) => void;
  onDeckEmpty: () => void;
  onUndoReady: (canUndo: boolean) => void;
};

export default function SwipeDeck({
  queue,
  votedCount,
  total,
  onVoted,
  onDeckEmpty,
  onUndoReady,
}: Props) {
  const [voting, setVoting] = useState(false);
  const [triggerVote, setTriggerVote] = useState<VoteChoice | null>(null);
  const votingRef = useRef(false);

  const handleVote = useCallback(
    async (choice: VoteChoice) => {
      if (votingRef.current || queue.length === 0) return;
      votingRef.current = true;
      const current = queue[0];
      setVoting(true);
      try {
        await submitVote(current.id, choice);
        onUndoReady(true);
        onVoted(current.id, choice);
        if (queue.length <= 1) onDeckEmpty();
      } catch (err) {
        console.error(err);
        alert("Could not save vote. Check your connection.");
      } finally {
        votingRef.current = false;
        setVoting(false);
        setTriggerVote(null);
      }
    },
    [voting, queue, onVoted, onDeckEmpty, onUndoReady]
  );

  const pressButton = (choice: VoteChoice) => {
    if (voting || queue.length === 0) return;
    setTriggerVote(choice);
  };

  useEffect(() => {
    queue.slice(1, 4).forEach((item) => {
      const img = new Image();
      img.src = item.imageUrl;
    });
  }, [queue]);

  if (queue.length === 0) return null;

  const visible = queue.slice(0, 3).reverse();
  const topId = queue[0]?.id;

  return (
    <div className="swipe-deck">
      <div className="deck-header">
        <ProgressRing current={votedCount} total={total} />
        <div className="deck-header-text">
          <span className="deck-label">Your tasting tour</span>
          <span className="deck-progress">
            {total - queue.length === 0
              ? "First bite — swipe to vote"
              : `${queue.length} dishes left`}
          </span>
        </div>
      </div>

      <div className="deck-stage">
        {visible.map((item) => (
          <SwipeCard
            key={item.id}
            item={item}
            isTop={item.id === topId}
            onVote={handleVote}
            triggerVote={item.id === topId ? triggerVote : null}
            onTriggerConsumed={() => setTriggerVote(null)}
          />
        ))}
      </div>

      <div className="swipe-hints" aria-hidden>
        <span className="hint-no">← Pass</span>
        <span className="hint-yes">Try →</span>
      </div>

      <div className="action-buttons">
        <button
          type="button"
          className="vote-btn no-btn"
          aria-label="Vote pass"
          disabled={voting}
          onClick={() => pressButton("no")}
        >
          <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden>
            <path
              fill="currentColor"
              d="M18.3 5.71a1 1 0 0 0-1.41 0L12 10.59 7.11 5.7A1 1 0 1 0 5.7 7.11L10.59 12l-4.89 4.89a1 1 0 1 0 1.41 1.41L12 13.41l4.89 4.89a1 1 0 0 0 1.41-1.41L13.41 12l4.89-4.89a1 1 0 0 0 0-1.4z"
            />
          </svg>
        </button>
        <button
          type="button"
          className="vote-btn yes-btn"
          aria-label="Vote try it"
          disabled={voting}
          onClick={() => pressButton("yes")}
        >
          <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden>
            <path
              fill="currentColor"
              d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
