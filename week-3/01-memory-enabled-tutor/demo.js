import { writeFile, mkdir } from "node:fs/promises";
import { statelessTurn, sharedArrayExercise } from "./stage-exercises.js";
import { MapMemory } from "./memory.js";
import { buildMessages } from "./prompt.js";

const records = [];
const recorder = (stage) => async (messages) => {
  records.push({ stage, messages });
  return "Scripted demonstration response; not live model output.";
};
await statelessTurn(
  "My preferred language is JavaScript.",
  recorder("1-stateless"),
);
await statelessTurn("Which language do I prefer?", recorder("1-stateless"));
const shared = sharedArrayExercise(recorder("2-shared-array-unsafe"));
await shared("chat-a", "My preferred language is JavaScript.");
await shared("chat-b", "My preferred language is Python.");
const store = new MapMemory();
for (const [id, prompt] of [
  ["chat-a", "My preferred language is JavaScript."],
  ["chat-b", "My preferred language is Python."],
  ["chat-a", "Which language do I prefer?"],
  ["chat-b", "Which language do I prefer?"],
]) {
  const messages = buildMessages(await store.read(id), prompt);
  const response = await recorder(`3-map:${id}`)(messages);
  await store.append(id, prompt, response);
}
const output = {
  mode: "Scripted provider; these are the actual assembled model inputs from each stage",
  observations: [
    "Stateless follow-up has no earlier preference.",
    "Shared array leaks chat-a JavaScript preference into chat-b context.",
    "Map follow-ups include only the matching history, including assistant messages.",
  ],
  records,
};
await mkdir(new URL("../evidence/", import.meta.url), { recursive: true });
await writeFile(
  new URL("../evidence/memory-stage-trace.json", import.meta.url),
  JSON.stringify(output, null, 2),
);
console.info(JSON.stringify(output, null, 2));
