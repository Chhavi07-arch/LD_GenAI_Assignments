import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { createHttpRecorder } from "../../test-support/http-evidence.js";
const { request, save } = createHttpRecorder();
import { fork } from "node:child_process";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import { connectDatabase } from "../../shared/db.js";
import { createApp } from "../app.js";
import { MongoMemory } from "../03-persistent-conversation-memory/memory.js";
import {
  Conversation,
  Message,
} from "../03-persistent-conversation-memory/models.js";

let db, uri;
before(async () => {
  db = await MongoMemoryReplSet.create({
    replSet: { count: 1, ip: "127.0.0.1" },
  });
  uri = db.getUri("week3_tests");
  await connectDatabase(uri);
});
beforeEach(async () => {
  await Message.deleteMany({});
  await Conversation.deleteMany({});
});
after(async () => {
  await mongoose.disconnect();
  await db?.stop();
});
const chat = (app, id, prompt) =>
  request(app).post("/api/tutor/chat").send({ conversationId: id, prompt });
const appWith = (invoke) => createApp({ store: new MongoMemory(), invoke });

test("Mongo: first turn creates metadata + pair, second preserves title and passes four messages", async () => {
  const inputs = [];
  const app = appWith(async (messages) => {
    inputs.push(messages);
    return "Scripted example answer";
  });
  assert.equal((await chat(app, "chat-a", "I prefer JavaScript.")).status, 200);
  assert.equal(await Conversation.countDocuments(), 1);
  assert.equal(await Message.countDocuments(), 2);
  assert.equal(
    (await chat(app, "chat-a", "Simplify the previous example.")).status,
    200,
  );
  assert.equal(await Conversation.countDocuments(), 1);
  assert.equal(await Message.countDocuments(), 4);
  assert.equal(
    (await Conversation.findById("chat-a")).title,
    "I prefer JavaScript.",
  );
  assert.deepEqual(
    inputs[1].map((m) => m.role),
    ["system", "user", "assistant", "user"],
  );
  assert.deepEqual(Object.keys(inputs[1][1]).sort(), ["content", "role"]);
  const snapshot = {
    provider: "scripted test double",
    conversations: await Conversation.find().lean(),
    messages: await Message.find().sort({ createdAt: 1, _id: 1 }).lean(),
    secondModelInput: inputs[1],
  };
  await writeFile(
    new URL("../evidence/database-snapshot.json", import.meta.url),
    JSON.stringify(snapshot, null, 2),
  );
});
test("Mongo: different ID receives no other conversation history", async () => {
  const inputs = [];
  const app = appWith(async (m) => {
    inputs.push(m);
    return "Answer";
  });
  await chat(app, "a", "My language is JavaScript");
  await chat(app, "b", "My language is Python");
  await chat(app, "b", "Which language?");
  assert.equal(inputs[1].length, 2);
  assert.ok(!JSON.stringify(inputs[2]).includes("JavaScript"));
  assert.ok(JSON.stringify(inputs[2]).includes("Python"));
});
test("Mongo: list and retrieval use no model; title truncated and activity sorted", async () => {
  const store = new MongoMemory();
  await store.append("older", "x".repeat(120), "Answer");
  await store.append("newer", "New title", "Answer");
  await Conversation.updateOne(
    { _id: "older" },
    { updatedAt: new Date("2026-01-01") },
    { timestamps: false },
  );
  await Conversation.updateOne(
    { _id: "newer" },
    { updatedAt: new Date("2026-01-02") },
    { timestamps: false },
  );
  let calls = 0;
  const app = createApp({
    store,
    invoke: async () => {
      calls++;
      return "Unexpected";
    },
  });
  const list = await request(app).get("/api/conversations");
  assert.equal(list.status, 200);
  assert.deepEqual(
    list.body.map((c) => c.id),
    ["newer", "older"],
  );
  assert.equal(list.body[1].title.length, 100);
  const messages = await request(app).get("/api/conversations/newer/messages");
  assert.equal(messages.status, 200);
  assert.deepEqual(
    messages.body.messages.map((m) => m.role),
    ["user", "assistant"],
  );
  assert.equal(
    (await request(app).get("/api/conversations/missing/messages")).status,
    404,
  );
  assert.equal(
    (await request(app).get("/api/conversations/bad.id/messages")).status,
    400,
  );
  assert.equal(calls, 0);
});
test("Mongo: equal timestamps use ObjectId as deterministic chronological tie-breaker", async () => {
  const timestamp = new Date("2026-12-14T00:00:00Z");
  await Conversation.create({ _id: "tie", title: "Equal timestamps" });
  await Message.collection.insertMany([
    {
      _id: new mongoose.Types.ObjectId("000000000000000000000002"),
      conversationId: "tie",
      role: "assistant",
      content: "Second",
      createdAt: timestamp,
      updatedAt: timestamp,
    },
    {
      _id: new mongoose.Types.ObjectId("000000000000000000000001"),
      conversationId: "tie",
      role: "user",
      content: "First",
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  ]);
  const messages = await new MongoMemory().read("tie");
  assert.deepEqual(
    messages.map((m) => m.content),
    ["First", "Second"],
  );
  const indexes = await Message.collection.indexes();
  assert.ok(
    indexes.some(
      (i) =>
        JSON.stringify(i.key) ===
        JSON.stringify({ conversationId: 1, createdAt: 1, _id: 1 }),
    ),
  );
});
test("Mongo: provider failure creates no fresh conversation and does not change existing history", async () => {
  const store = new MongoMemory();
  await store.append("existing", "Prior", "Answer");
  const app = createApp({
    store,
    invoke: async () => {
      throw new Error("provider failure");
    },
  });
  assert.equal((await chat(app, "fresh", "Hello")).status, 502);
  assert.equal((await chat(app, "existing", "Follow-up")).status, 502);
  assert.equal(await Conversation.countDocuments(), 1);
  assert.equal(await Message.countDocuments(), 2);
  assert.equal(
    (
      await chat(
        appWith(async () => "  "),
        "fresh",
        "Hi",
      )
    ).status,
    502,
  );
});
test("Mongo: failed pair validation rolls back metadata and both messages", async () => {
  await assert.rejects(() =>
    new MongoMemory().append("rollback", "Valid user text", ""),
  );
  assert.equal(await Conversation.countDocuments(), 0);
  assert.equal(await Message.countDocuments(), 0);
});
test("Mongo: database read/write failures produce 500 rather than false success", async () => {
  let calls = 0;
  await mongoose.disconnect();
  try {
    assert.equal(
      (
        await chat(
          appWith(async () => {
            calls++;
            return "Answer";
          }),
          "a",
          "Hi",
        )
      ).status,
      500,
    );
    assert.equal(calls, 0);
  } finally {
    await connectDatabase(uri);
  }
  const store = new MongoMemory();
  store.append = async () => {
    throw new Error("simulated write failure");
  };
  const r = await chat(
    createApp({ store, invoke: async () => "Generated text" }),
    "a",
    "Hi",
  );
  assert.equal(r.status, 500);
  assert.equal(await Message.countDocuments(), 0);
});
test("Mongo: invalid input rejected before provider/database writes", async () => {
  let calls = 0;
  const app = appWith(async () => {
    calls++;
    return "Answer";
  });
  for (const [id, prompt] of [
    ["bad.id", "Hello"],
    ["valid", " "],
    ["a".repeat(101), "Hello"],
  ])
    assert.equal((await chat(app, id, prompt)).status, 400);
  assert.equal(calls, 0);
  assert.equal(await Message.countDocuments(), 0);
});

async function startProcess() {
  const child = fork(
    fileURLToPath(new URL("./fixtures/tutor-process.js", import.meta.url)),
    [],
    {
      env: { PATH: process.env.PATH, NODE_ENV: "test", MONGODB_URI: uri },
      stdio: ["ignore", "ignore", "pipe", "ipc"],
    },
  );
  const inputs = [];
  let stderr = "";
  child.stderr.on("data", (chunk) => {
    stderr += chunk;
  });
  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error("Test server startup timed out"));
    }, 15000);
    child.on("message", (message) => {
      if (message.type === "model-input") inputs.push(message.messages);
      if (message.type === "ready") {
        clearTimeout(timer);
        resolve(message.port);
      }
    });
    child.once("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.once("exit", (code) => {
      clearTimeout(timer);
      if (code) reject(new Error(`Test server exited: ${stderr}`));
    });
  });
  return { child, inputs, port };
}
async function stopProcess(child) {
  if (child.exitCode !== null) return;
  const stopped = new Promise((resolve) => child.once("exit", resolve));
  child.kill("SIGTERM");
  await stopped;
}
test("Mongo: actual server process restart reopens the same persisted history", async () => {
  let first, second;
  const post = async (port, prompt) => {
    const r = await fetch(`http://127.0.0.1:${port}/api/tutor/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: "restart-demo", prompt }),
    });
    assert.equal(r.status, 200);
    return r.json();
  };
  try {
    first = await startProcess();
    const beforeRestart = await post(
      first.port,
      "My preferred language is JavaScript.",
    );
    await stopProcess(first.child);
    second = await startProcess();
    const afterRestart = await post(
      second.port,
      "Which language did I mention?",
    );
    assert.equal(second.inputs[0].length, 4);
    assert.equal(
      second.inputs[0][1].content,
      "My preferred language is JavaScript.",
    );
    assert.equal(await Conversation.countDocuments(), 1);
    assert.equal(await Message.countDocuments(), 4);
    await writeFile(
      new URL("../evidence/restart-trace.json", import.meta.url),
      JSON.stringify(
        {
          provider:
            "scripted test double; two actual Node server processes with the same MongoDB",
          beforeRestart,
          afterRestart,
          modelInputAfterRestart: second.inputs[0],
          conversationCount: 1,
          messageCount: 4,
        },
        null,
        2,
      ),
    );
  } finally {
    if (first) await stopProcess(first.child);
    if (second) await stopProcess(second.child);
  }
});

after(() =>
  save(new URL("../evidence/mongo-http-responses.json", import.meta.url)),
);
