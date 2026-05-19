import "./ProgressRing.css";

type Props = {
  current: number;
  total: number;
};

export default function ProgressRing({ current, total }: Props) {
  const pct = total > 0 ? Math.min(current / total, 1) : 0;
  const circumference = 2 * Math.PI * 18;
  const dash = circumference * pct;

  return (
    <div className="progress-ring" aria-label={`Progress ${current} of ${total}`}>
      <svg width="44" height="44" viewBox="0 0 44 44">
        <circle className="ring-bg" cx="22" cy="22" r="18" />
        <circle
          className="ring-fill"
          cx="22"
          cy="22"
          r="18"
          strokeDasharray={`${dash} ${circumference}`}
        />
      </svg>
      <span className="ring-label">
        <strong>{current}</strong>
        <small>/{total}</small>
      </span>
    </div>
  );
}
