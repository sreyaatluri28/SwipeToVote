import { useMemo, useState } from "react";
import type { ResultRow, SortMode, VoteChoice } from "../types";
import "./ResultsView.css";

type Props = {
  results: ResultRow[];
  userVotes: Record<string, VoteChoice>;
  onClose: () => void;
  showMatchesOnly?: boolean;
};

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: "most-loved", label: "Most loved" },
  { value: "most-hated", label: "Most passed" },
  { value: "most-divisive", label: "Most divisive" },
  { value: "most-voted", label: "Most voted" },
];

function sortResults(rows: ResultRow[], mode: SortMode): ResultRow[] {
  const copy = [...rows];
  switch (mode) {
    case "most-loved":
      return copy.sort((a, b) => b.yesRate - a.yesRate || b.totalVotes - a.totalVotes);
    case "most-hated":
      return copy.sort((a, b) => a.yesRate - b.yesRate || b.totalVotes - a.totalVotes);
    case "most-divisive":
      return copy.sort((a, b) => b.divisiveness - a.divisiveness);
    case "most-voted":
      return copy.sort((a, b) => b.totalVotes - a.totalVotes);
    default:
      return copy;
  }
}

function rankMedal(index: number): string | null {
  if (index === 0) return "🥇";
  if (index === 1) return "🥈";
  if (index === 2) return "🥉";
  return null;
}

export default function ResultsView({
  results,
  userVotes,
  onClose,
  showMatchesOnly = false,
}: Props) {
  const [sort, setSort] = useState<SortMode>("most-loved");
  const [hideUnvoted, setHideUnvoted] = useState(false);

  const filtered = useMemo(() => {
    let rows = results;
    if (showMatchesOnly) {
      rows = rows.filter(
        (r) => userVotes[r.id] === "yes" && r.yesRate >= 0.6 && r.totalVotes >= 3
      );
    }
    if (hideUnvoted) {
      rows = rows.filter((r) => r.totalVotes > 0);
    }
    return sortResults(rows, sort);
  }, [results, userVotes, sort, hideUnvoted, showMatchesOnly]);

  return (
    <div className="results-view">
      <header className="results-header">
        <button type="button" className="back-btn" onClick={onClose}>
          <span aria-hidden>↑</span> Back to swipe
        </button>
        <h1>{showMatchesOnly ? "Your matches" : "Crowd rankings"}</h1>
        <p className="results-sub">
          {showMatchesOnly
            ? "You and the crowd agree — 60%+ yes rate"
            : "Live aggregate from every voter"}
        </p>
      </header>

      <div className="filters">
        <div className="sort-chips" role="tablist" aria-label="Sort results">
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={sort === opt.value}
              className={sort === opt.value ? "active" : ""}
              onClick={() => setSort(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <label className="toggle-unvoted">
          <input
            type="checkbox"
            checked={hideUnvoted}
            onChange={(e) => setHideUnvoted(e.target.checked)}
          />
          <span className="toggle-track" />
          <span>Hide unvoted</span>
        </label>
      </div>

      <ul className="results-list">
        {filtered.map((row, index) => {
          const pct = Math.round(row.yesRate * 100);
          const userChoice = userVotes[row.id];
          const medal = rankMedal(index);

          return (
            <li
              key={row.id}
              className={`result-row ${index < 3 ? "top-rank" : ""}`}
              style={{ ["--row-i" as string]: index }}
            >
              <div className="rank-col">
                {medal ? (
                  <span className="medal" aria-label={`Rank ${index + 1}`}>
                    {medal}
                  </span>
                ) : (
                  <span className="rank-num">#{index + 1}</span>
                )}
              </div>
              <div className="thumb-wrap">
                <img src={row.imageUrl} alt="" width={56} height={56} loading="lazy" />
              </div>
              <div className="result-meta">
                <strong>{row.label}</strong>
                <div className="pct-row">
                  <span className="pct">{pct}% would try</span>
                  <div className="pct-bar" aria-hidden>
                    <div className="pct-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <span className="counts">
                  {row.yesCount} yes · {row.noCount} pass
                  {row.totalVotes === 0 && " · awaiting votes"}
                </span>
                {userChoice && (
                  <span className={`you-voted ${userChoice}`}>
                    You voted {userChoice === "yes" ? "try" : "pass"}
                  </span>
                )}
              </div>
            </li>
          );
        })}
        {filtered.length === 0 && (
          <li className="empty-results">
            <span className="empty-icon">🍽️</span>
            <p>No dishes match this filter yet.</p>
            <p className="empty-hint">Keep swiping or change the sort.</p>
          </li>
        )}
      </ul>
    </div>
  );
}
