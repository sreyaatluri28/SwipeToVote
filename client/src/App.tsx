import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchItems,
  fetchProgress,
  fetchResults,
  undoLastVote,
} from "./api";
import type { Item, ResultRow, VoteChoice } from "./types";
import SwipeDeck from "./components/SwipeDeck";
import ResultsView from "./components/ResultsView";
import PullToResults from "./components/PullToResults";
import LoadingScreen from "./components/LoadingScreen";
import "./App.css";

type View = "swipe" | "results" | "matches" | "done";

const NAV = [
  { id: "swipe" as const, label: "Vote", icon: "🃏" },
  { id: "results" as const, label: "Results", icon: "📊" },
  { id: "matches" as const, label: "Matches", icon: "✨" },
];

export default function App() {
  const [items, setItems] = useState<Item[]>([]);
  const [votedIds, setVotedIds] = useState<Set<string>>(new Set());
  const [results, setResults] = useState<ResultRow[]>([]);
  const [userVotes, setUserVotes] = useState<Record<string, VoteChoice>>({});
  const [view, setView] = useState<View>("swipe");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [canUndo, setCanUndo] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [allItems, { userVotes: uv, results: res }, progress] = await Promise.all([
        fetchItems(),
        fetchResults(),
        fetchProgress(),
      ]);
      setItems(allItems);
      setResults(res);
      setUserVotes(uv);
      setVotedIds(new Set(Object.keys(uv)));
      if (progress.voted >= progress.total && progress.total > 0) {
        setView("done");
      }
    } catch {
      setError("Could not connect to the server. Is it running?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (view !== "results" && view !== "matches" && view !== "done") return;
    const id = setInterval(async () => {
      try {
        const data = await fetchResults();
        setResults(data.results);
        setUserVotes(data.userVotes);
      } catch {
        /* background refresh */
      }
    }, 8000);
    return () => clearInterval(id);
  }, [view]);

  const queue = useMemo(
    () => items.filter((i) => !votedIds.has(i.id)),
    [items, votedIds]
  );

  const votedCount = votedIds.size;
  const total = items.length;
  const deckEmpty = total > 0 && queue.length === 0;

  const handleVoted = useCallback(
    (itemId: string, choice: VoteChoice) => {
      setVotedIds((prev) => {
        const next = new Set(prev).add(itemId);
        if (next.size >= total && total > 0) setView("done");
        return next;
      });
      setUserVotes((prev) => ({ ...prev, [itemId]: choice }));
      setResults((prev) =>
        prev.map((r) =>
          r.id === itemId
            ? {
                ...r,
                yesCount: r.yesCount + (choice === "yes" ? 1 : 0),
                noCount: r.noCount + (choice === "no" ? 1 : 0),
                totalVotes: r.totalVotes + 1,
                yesRate:
                  (r.yesCount + (choice === "yes" ? 1 : 0)) / (r.totalVotes + 1),
              }
            : r
        )
      );
    },
    [total]
  );

  const handleUndo = async () => {
    if (!canUndo) return;
    try {
      const undone = await undoLastVote();
      setVotedIds((prev) => {
        const next = new Set(prev);
        next.delete(undone.itemId);
        return next;
      });
      setUserVotes((prev) => {
        const next = { ...prev };
        delete next[undone.itemId];
        return next;
      });
      setCanUndo(false);
      setView("swipe");
      const data = await fetchResults();
      setResults(data.results);
    } catch {
      alert("Nothing to undo.");
    }
  };

  const setNav = (id: View) => {
    if (id === "swipe" && deckEmpty && view === "done") {
      setView("done");
      return;
    }
    setView(id);
  };

  if (loading) {
    return (
      <div className="app-shell">
        <LoadingScreen />
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-shell">
        <div className="center-state error-state">
          <span className="error-icon">⚠️</span>
          <p>{error}</p>
          <button type="button" className="btn-primary" onClick={load}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  const activeNav = view === "done" ? "swipe" : view;

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="brand-lockup">
          <span className="brand-icon" aria-hidden>
            🌮
          </span>
          <div>
            <span className="brand-name">Street Bites</span>
            <span className="brand-tagline">Swipe global street food</span>
          </div>
        </div>
        <nav className="nav-tabs" aria-label="Main">
          {NAV.map(({ id, label, icon }) => (
            <button
              key={id}
              type="button"
              className={activeNav === id ? "active" : ""}
              onClick={() => setNav(id)}
            >
              <span className="nav-icon" aria-hidden>
                {icon}
              </span>
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className={`main-area view-${view}`}>
        {(view === "results" || view === "matches") && (
          <ResultsView
            results={results}
            userVotes={userVotes}
            showMatchesOnly={view === "matches"}
            onClose={() => setView(deckEmpty ? "done" : "swipe")}
          />
        )}

        {view === "done" && (
          <div className="center-state done-state">
            <div className="done-badge" aria-hidden>
              🎉
            </div>
            <h2>You&apos;ve tasted the whole menu!</h2>
            <p>{total} street foods ranked. See what the crowd thinks.</p>
            <button type="button" className="btn-primary" onClick={() => setView("results")}>
              View crowd rankings
            </button>
            <button type="button" className="btn-secondary" onClick={() => setView("matches")}>
              See your matches
            </button>
          </div>
        )}

        {view === "swipe" && !deckEmpty && (
          <PullToResults onOpenResults={() => setView("results")}>
            <SwipeDeck
              queue={queue}
              votedCount={votedCount}
              total={total}
              onVoted={handleVoted}
              onDeckEmpty={() => setView("done")}
              onUndoReady={setCanUndo}
            />
          </PullToResults>
        )}

        {view === "swipe" && deckEmpty && (
          <div className="center-state done-state compact">
            <h2>All caught up</h2>
            <button type="button" className="btn-primary" onClick={() => setView("results")}>
              See crowd results
            </button>
          </div>
        )}
      </main>

      {view === "swipe" && !deckEmpty && (
        <footer className="bottom-bar">
          <button
            type="button"
            className="undo-btn"
            disabled={!canUndo}
            onClick={handleUndo}
          >
            ↩ Undo last swipe
          </button>
        </footer>
      )}
    </div>
  );
}
