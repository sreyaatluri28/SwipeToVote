import { Router, Request, Response } from "express";
import { store, VoteChoice } from "./store.js";

export const router = Router();

router.get("/items", (_req: Request, res: Response) => {
  const data = store.load();
  const items = data.items.map((i) => ({
    id: i.id,
    label: i.label,
    description: i.description,
    imageUrl: i.image_url,
  }));
  res.json({ items });
});

router.post("/vote", (req: Request, res: Response) => {
  const { itemId, choice, sessionId } = req.body ?? {};

  if (typeof itemId !== "string" || !itemId.trim()) {
    res.status(400).json({ error: "itemId must be a non-empty string" });
    return;
  }
  if (choice !== "yes" && choice !== "no") {
    res.status(400).json({ error: "choice must be 'yes' or 'no'" });
    return;
  }
  if (typeof sessionId !== "string" || sessionId.length < 8 || sessionId.length > 64) {
    res.status(400).json({ error: "sessionId must be a string between 8 and 64 chars" });
    return;
  }

  const result = store.withStore((data) => {
    if (!data.items.some((i) => i.id === itemId)) {
      return { status: 404 as const };
    }

    const existing = data.votes.find(
      (v) => v.item_id === itemId && v.session_id === sessionId
    );

    if (existing) {
      if (existing.choice === choice) {
        return { status: 200 as const, body: { ok: true, duplicate: true } };
      }
      existing.choice = choice;
      existing.created_at = new Date().toISOString();
      return { status: 200 as const, body: { ok: true, updated: true } };
    }

    data.votes.push({
      id: data.nextVoteId++,
      item_id: itemId,
      session_id: sessionId,
      choice: choice as VoteChoice,
      created_at: new Date().toISOString(),
    });
    return { status: 201 as const, body: { ok: true } };
  });

  if (result.status === 404) {
    res.status(404).json({ error: "Item not found" });
    return;
  }
  res.status(result.status).json(result.body);
});

router.delete("/vote/last", (req: Request, res: Response) => {
  const sessionId =
    typeof req.query.sessionId === "string" ? req.query.sessionId : req.body?.sessionId;

  if (typeof sessionId !== "string" || sessionId.length < 8) {
    res.status(400).json({ error: "sessionId required" });
    return;
  }

  const result = store.withStore((data) => {
    const sessionVotes = data.votes
      .filter((v) => v.session_id === sessionId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);

    const last = sessionVotes[0];
    if (!last) return null;

    data.votes = data.votes.filter((v) => v.id !== last.id);
    return {
      itemId: last.item_id,
      choice: last.choice,
    };
  });

  if (!result) {
    res.status(404).json({ error: "No votes to undo" });
    return;
  }
  res.json({ ok: true, undone: result });
});

router.get("/results", (req: Request, res: Response) => {
  const sessionId =
    typeof req.query.sessionId === "string" ? req.query.sessionId : undefined;

  const data = store.load();

  const results = data.items.map((item) => {
    const itemVotes = data.votes.filter((v) => v.item_id === item.id);
    const yesCount = itemVotes.filter((v) => v.choice === "yes").length;
    const noCount = itemVotes.filter((v) => v.choice === "no").length;
    const totalVotes = itemVotes.length;
    const yesRate = totalVotes > 0 ? yesCount / totalVotes : 0;
    const noRate = totalVotes > 0 ? noCount / totalVotes : 0;
    const divisiveness = totalVotes > 0 ? 1 - Math.abs(yesRate - noRate) : 0;

    return {
      id: item.id,
      label: item.label,
      description: item.description,
      imageUrl: item.image_url,
      yesCount,
      noCount,
      totalVotes,
      yesRate,
      noRate,
      divisiveness,
      skipped: totalVotes === 0,
    };
  });

  let userVotes: Record<string, VoteChoice> = {};
  if (sessionId) {
    for (const v of data.votes.filter((x) => x.session_id === sessionId)) {
      userVotes[v.item_id] = v.choice;
    }
  }

  res.json({ results, userVotes, updatedAt: new Date().toISOString() });
});

router.get("/session/:sessionId/progress", (req: Request, res: Response) => {
  const { sessionId } = req.params;
  const data = store.load();
  const total = data.items.length;
  const voted = data.votes.filter((v) => v.session_id === sessionId).length;

  res.json({ total, voted, remaining: total - voted });
});
