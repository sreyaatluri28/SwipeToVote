import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const storePath = path.join(__dirname, "..", "data", "store.json");

export type ItemRow = {
  id: string;
  label: string;
  description: string;
  image_url: string;
};

export type VoteChoice = "yes" | "no";

export type VoteRow = {
  id: number;
  item_id: string;
  session_id: string;
  choice: VoteChoice;
  created_at: string;
};

type StoreData = {
  items: ItemRow[];
  votes: VoteRow[];
  nextVoteId: number;
};

const defaultData: StoreData = { items: [], votes: [], nextVoteId: 1 };

function readStore(): StoreData {
  if (!fs.existsSync(storePath)) {
    return { ...defaultData };
  }
  return JSON.parse(fs.readFileSync(storePath, "utf-8")) as StoreData;
}

function writeStore(data: StoreData) {
  const dir = path.dirname(storePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${storePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, storePath);
}

/** Simple mutex: Node is single-threaded; sync I/O serializes per tick. */
export const store = {
  load(): StoreData {
    return readStore();
  },

  save(data: StoreData) {
    writeStore(data);
  },

  withStore<T>(fn: (data: StoreData) => T): T {
    const data = readStore();
    const result = fn(data);
    writeStore(data);
    return result;
  },
};

export function initSchema() {
  if (!fs.existsSync(storePath)) {
    writeStore({ ...defaultData });
  }
}
