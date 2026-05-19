import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { initSchema, store } from "./store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seedPath = path.join(__dirname, "..", "data", "seed-items.json");

initSchema();

type ItemRow = {
  id: string;
  label: string;
  description: string;
  image_url: string;
};

const items = JSON.parse(fs.readFileSync(seedPath, "utf-8")) as ItemRow[];

if (items.length < 100) {
  throw new Error(`Seed file must contain at least 100 items, found ${items.length}`);
}

const data = store.load();
data.items = items;
store.save(data);
console.log(`Seeded ${items.length} items`);
