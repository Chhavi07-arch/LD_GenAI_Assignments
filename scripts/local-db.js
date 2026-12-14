import { MongoMemoryReplSet } from "mongodb-memory-server";
import { mkdir } from "node:fs/promises";
import path from "node:path";
const dbPath = path.resolve(".cache/mongodb");
await mkdir(dbPath, { recursive: true });
const db = await MongoMemoryReplSet.create({
  instanceOpts: [{ port: 27018, dbPath }],
  replSet: {
    count: 1,
    name: "genai-rs",
    ip: "127.0.0.1",
    storageEngine: "wiredTiger",
  },
});
console.info(
  "Local MongoDB ready: mongodb://127.0.0.1:27018/ld_genai_assignments?replicaSet=genai-rs",
);
console.info(
  "Synthetic local data persists in ignored .cache/mongodb. Press Ctrl+C to stop.",
);
let stopping = false;
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, async () => {
    if (stopping) return;
    stopping = true;
    await db.stop({ doCleanup: false });
    process.exit(0);
  });
