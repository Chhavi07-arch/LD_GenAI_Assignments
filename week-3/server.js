import "dotenv/config";
import { createApp } from "./app.js";
import { MapMemory } from "./01-memory-enabled-tutor/memory.js";
const mode =
  process.argv.find((arg) => arg.startsWith("--store="))?.split("=")[1] ||
  "map";
let store;
if (mode === "map") store = new MapMemory();
else if (mode === "mongo") {
  const { MongoMemory } =
    await import("./03-persistent-conversation-memory/memory.js");
  const { connectDatabase } = await import("../shared/db.js");
  if (!process.env.MONGODB_URI) throw new Error("Set MONGODB_URI in .env");
  await connectDatabase(process.env.MONGODB_URI);
  store = new MongoMemory();
} else throw new Error("Choose --store=map or --store=mongo");
const port = Number(process.env.PORT || 3000);
createApp({ store }).listen(port, "127.0.0.1", () =>
  console.info(`Week 3 (${mode}): http://127.0.0.1:${port}`),
);
