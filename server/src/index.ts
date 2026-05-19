import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import { initSchema } from "./store.js";
import { router } from "./routes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3001;
const isProd = process.env.NODE_ENV === "production";

initSchema();

const storeFile = path.join(__dirname, "..", "data", "store.json");
const seedFile = path.join(__dirname, "..", "data", "seed-items.json");
if (!fs.existsSync(storeFile) || JSON.parse(fs.readFileSync(storeFile, "utf-8")).items.length === 0) {
  console.warn("No items in store. Run: npm run seed --prefix server");
}

const app = express();
app.use(cors());
app.use(express.json({ limit: "16kb" }));

app.get("/api/health", (_req, res) => {
  let count = 0;
  if (fs.existsSync(storeFile)) {
    count = JSON.parse(fs.readFileSync(storeFile, "utf-8")).items?.length ?? 0;
  }
  res.json({ ok: true, items: count });
});

app.use("/api", router);

if (isProd) {
  const clientDist = path.join(__dirname, "..", "..", "client", "dist");
  app.use(express.static(clientDist));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
