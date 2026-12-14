import { upstream } from "../../shared/http.js";
import { buildMessages } from "./prompt.js";

// Learning stages only. The actual HTTP server uses MapMemory or MongoMemory.
export const statelessTurn = (prompt, invoke) =>
  upstream(() => invoke(buildMessages([], prompt)));
export function sharedArrayExercise(invoke) {
  const history = []; // Intentionally shared: demonstrates why this is unsafe for multiple chats.
  return async (_conversationId, prompt) => {
    const response = await upstream(() =>
      invoke(buildMessages(history, prompt)),
    );
    history.push(
      { role: "user", content: prompt },
      { role: "assistant", content: response },
    );
    return response;
  };
}
