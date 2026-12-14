import mongoose from "mongoose";
import { connectDatabase } from "../../../shared/db.js";
import { MongoMemory } from "../../03-persistent-conversation-memory/memory.js";
import { createApp } from "../../app.js";
await connectDatabase(process.env.MONGODB_URI);
const server = createApp({
  store: new MongoMemory(),
  invoke: async (messages) => {
    process.send?.({ type: "model-input", messages });
    return `SCRIPTED TEST PROVIDER: ${messages
      .filter((m) => m.role === "user")
      .map((m) => m.content)
      .join(" | ")}`;
  },
}).listen(0, "127.0.0.1", () =>
  process.send?.({ type: "ready", port: server.address().port }),
);
process.on("SIGTERM", () =>
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  }),
);
