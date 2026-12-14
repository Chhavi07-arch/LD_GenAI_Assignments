import "dotenv/config";
import { connectDatabase } from "../shared/db.js";
import { createApp } from "./app.js";
if (!process.env.MONGODB_URI) throw new Error("Set MONGODB_URI in .env");
await connectDatabase(process.env.MONGODB_URI);
const port = Number(process.env.PORT || 3000);
createApp().listen(port, "127.0.0.1", () =>
  console.info(`Week 2 API: http://127.0.0.1:${port}`),
);
