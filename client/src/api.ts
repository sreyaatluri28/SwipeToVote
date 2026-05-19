import type { Item, ResultRow, VoteChoice } from "./types";

const API = "/api";

export function getSessionId(): string {
  const key = "street-bites-session";
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(key, id);
  }
  return id;
}

export async function fetchItems(): Promise<Item[]> {
  const res = await fetch(`${API}/items`);
  if (!res.ok) throw new Error("Failed to load items");
  const data = await res.json();
  return data.items;
}

export async function submitVote(itemId: string, choice: VoteChoice): Promise<void> {
  const res = await fetch(`${API}/vote`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ itemId, choice, sessionId: getSessionId() }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? "Vote failed");
  }
}

export async function undoLastVote(): Promise<{ itemId: string; choice: VoteChoice }> {
  const sessionId = getSessionId();
  const res = await fetch(`${API}/vote/last?sessionId=${encodeURIComponent(sessionId)}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? "Undo failed");
  }
  const data = await res.json();
  return data.undone;
}

export async function fetchResults(): Promise<{
  results: ResultRow[];
  userVotes: Record<string, VoteChoice>;
}> {
  const sessionId = getSessionId();
  const res = await fetch(`${API}/results?sessionId=${encodeURIComponent(sessionId)}`);
  if (!res.ok) throw new Error("Failed to load results");
  return res.json();
}

export async function fetchProgress(): Promise<{ total: number; voted: number }> {
  const sessionId = getSessionId();
  const res = await fetch(`${API}/session/${encodeURIComponent(sessionId)}/progress`);
  if (!res.ok) return { total: 0, voted: 0 };
  return res.json();
}
