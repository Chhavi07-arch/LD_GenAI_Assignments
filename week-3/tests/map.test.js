import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createHttpRecorder } from "../../test-support/http-evidence.js";
const { request, save } = createHttpRecorder();
import { createApp } from "../app.js";
import { MapMemory } from "../01-memory-enabled-tutor/memory.js";
import {
  statelessTurn,
  sharedArrayExercise,
} from "../01-memory-enabled-tutor/stage-exercises.js";

test("stateless and single-array stages expose their different model inputs", async () => {
  const inputs = [];
  const invoke = async (messages) => {
    inputs.push(messages);
    return "Scripted answer";
  };
  await statelessTurn("My language is JavaScript", invoke);
  await statelessTurn("Which language?", invoke);
  assert.equal(inputs[1].length, 2);
  assert.ok(!JSON.stringify(inputs[1]).includes("My language is JavaScript"));
  const shared = sharedArrayExercise(invoke);
  await shared("a", "My language is JavaScript");
  await shared("b", "Which language?");
  assert.ok(JSON.stringify(inputs[3]).includes("My language is JavaScript"));
});
test("Map: A and B histories isolate preferences and include previous assistant", async () => {
  const store = new MapMemory();
  const inputs = [];
  const app = createApp({
    store,
    invoke: async (messages) => {
      inputs.push(messages);
      return "Example answer";
    },
  });
  for (const [conversationId, prompt] of [
    ["a", "My language is JavaScript"],
    ["b", "My language is Python"],
    ["a", "Which language?"],
    ["b", "Simplify the previous example"],
  ])
    assert.equal(
      (
        await request(app)
          .post("/api/tutor/chat")
          .send({ conversationId, prompt })
      ).status,
      200,
    );
  assert.deepEqual(
    inputs[2].map((m) => m.role),
    ["system", "user", "assistant", "user"],
  );
  assert.ok(JSON.stringify(inputs[2]).includes("JavaScript"));
  assert.ok(!JSON.stringify(inputs[2]).includes("Python"));
  assert.ok(JSON.stringify(inputs[3]).includes("Python"));
  assert.ok(!JSON.stringify(inputs[3]).includes("JavaScript"));
  assert.equal(
    inputs[2].filter((m) => m.content === "Which language?").length,
    1,
  );
});
test("Map: clearing A removes only A; reuse has empty context", async () => {
  const store = new MapMemory();
  await store.append("a", "A question", "A answer");
  await store.append("b", "B question", "B answer");
  let captured;
  const app = createApp({
    store,
    invoke: async (messages) => {
      captured = messages;
      return "New answer";
    },
  });
  assert.equal(
    (await request(app).delete("/api/tutor/conversations/a")).status,
    204,
  );
  assert.equal((await store.read("b")).length, 2);
  await request(app)
    .post("/api/tutor/chat")
    .send({ conversationId: "a", prompt: "Start again" });
  assert.equal(captured.length, 2);
});
test("Map: new server store starts empty; callers cannot mutate stored arrays", async () => {
  const store = new MapMemory();
  await store.append("a", "Question", "Answer");
  const snapshot = await store.read("a");
  snapshot[0].content = "changed";
  assert.equal((await store.read("a"))[0].content, "Question");
  assert.deepEqual(await new MapMemory().read("a"), []);
});
test("Map: invalid IDs, blank prompts and oversized prompts never invoke model", async () => {
  let calls = 0;
  const app = createApp({
    invoke: async () => {
      calls++;
      return "x";
    },
  });
  for (const body of [
    { prompt: "Hi" },
    { conversationId: "../a", prompt: "Hi" },
    { conversationId: "a".repeat(101), prompt: "Hi" },
    { conversationId: "a", prompt: " " },
    { conversationId: "a", prompt: "x".repeat(10001) },
  ])
    assert.equal(
      (await request(app).post("/api/tutor/chat").send(body)).status,
      400,
    );
  assert.equal(calls, 0);
  assert.equal(
    (await request(app).delete("/api/tutor/conversations/a.b")).status,
    400,
  );
});
test("Map: provider failure and empty response leave successful history unchanged", async () => {
  const store = new MapMemory();
  await store.append("a", "Earlier", "Success");
  for (const invoke of [
    async () => "",
    async () => {
      throw new Error("sensitive upstream detail");
    },
  ]) {
    const response = await request(createApp({ store, invoke }))
      .post("/api/tutor/chat")
      .send({ conversationId: "a", prompt: "Fail" });
    assert.equal(response.status, 502);
    assert.ok(!JSON.stringify(response.body).includes("sensitive"));
    assert.equal((await store.read("a")).length, 2);
  }
});
test("Map: simultaneous same-ID turns serialize and second sees first reply", async () => {
  const inputs = [];
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  let started;
  const firstStarted = new Promise((resolve) => {
    started = resolve;
  });
  const app = createApp({
    invoke: async (messages) => {
      inputs.push(messages);
      if (inputs.length === 1) {
        started();
        await gate;
      }
      return "Answer";
    },
  });
  const first = request(app)
    .post("/api/tutor/chat")
    .send({ conversationId: "a", prompt: "First" })
    .then((r) => r);
  await firstStarted;
  const second = request(app)
    .post("/api/tutor/chat")
    .send({ conversationId: "a", prompt: "Second" })
    .then((r) => r);
  release();
  const responses = await Promise.all([first, second]);
  assert.deepEqual(
    responses.map((r) => r.status),
    [200, 200],
  );
  assert.equal(inputs[1].length, 4);
  assert.equal(inputs[1][1].content, "First");
});
test("Map: failed turn releases the queue and next valid turn succeeds", async () => {
  let count = 0;
  const app = createApp({
    invoke: async () => {
      if (++count === 1) throw new Error("fail");
      return "Recovered";
    },
  });
  const body = { conversationId: "a", prompt: "Question" };
  assert.equal(
    (await request(app).post("/api/tutor/chat").send(body)).status,
    502,
  );
  assert.equal(
    (await request(app).post("/api/ai/chat").send(body)).status,
    200,
  );
});

after(() =>
  save(new URL("../evidence/map-http-responses.json", import.meta.url)),
);
