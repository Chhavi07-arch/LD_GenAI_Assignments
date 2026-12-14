import { z } from "zod";
import {
  baseApp,
  finishApp,
  route,
  validate,
  conversationId,
  textField,
  upstream,
  HttpError,
} from "../shared/http.js";
import { invokeMessages } from "../shared/ai.js";
import {
  MapMemory,
  ConversationQueue,
} from "./01-memory-enabled-tutor/memory.js";
import { buildMessages } from "./01-memory-enabled-tutor/prompt.js";
const chatSchema = z.object({ conversationId, prompt: textField() }).strict();
export function createApp({
  store = new MapMemory(),
  invoke = invokeMessages,
  queue = new ConversationQueue(),
} = {}) {
  const app = baseApp();
  app.get("/api/tutor/config", (_req, res) =>
    res.json({ storage: store.mode }),
  );
  const chat = route(async (req, res) => {
    const { conversationId: id, prompt } = validate(chatSchema, req.body);
    await queue.run(id, async () => {
      const history = await store.read(id);
      const response = await upstream(() =>
        invoke(buildMessages(history, prompt)),
      );
      if (response.length > 100000)
        throw new HttpError(502, "AI response exceeds the supported length");
      await store.append(id, prompt, response);
      res.json({ conversationId: id, response });
    });
  });
  app.post("/api/tutor/chat", chat);
  app.post("/api/ai/chat", chat);
  if (store.mode === "map")
    app.delete(
      "/api/tutor/conversations/:id",
      route(async (req, res) => {
        const id = validate(conversationId, req.params.id);
        await queue.run(id, () => store.clear(id));
        res.sendStatus(204);
      }),
    );
  if (store.mode === "mongo") {
    app.get(
      "/api/conversations",
      route(async (_req, res) => res.json(await store.list())),
    );
    app.get(
      "/api/conversations/:id/messages",
      route(async (req, res) =>
        res.json(await store.messages(validate(conversationId, req.params.id))),
      ),
    );
  }
  return finishApp(app);
}
