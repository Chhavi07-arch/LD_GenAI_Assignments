import "dotenv/config";
import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { setTimeout as pause } from "node:timers/promises";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { createApp } from "../week-3/app.js";
import { MongoMemory } from "../week-3/03-persistent-conversation-memory/memory.js";
import {
  Conversation,
  Message,
} from "../week-3/03-persistent-conversation-memory/models.js";
import { connectDatabase } from "../shared/db.js";
import { invokeMessages } from "../shared/ai.js";

if (process.argv.includes("--serve")) {
  await connectDatabase(process.env.MONGODB_URI);
  const server = createApp({
    store: new MongoMemory(),
    invoke: async (messages) => {
      process.send({ type: "model-input", messages });
      return invokeMessages(messages);
    },
  }).listen(0, "127.0.0.1");
  await once(server, "listening");
  process.send({ type: "ready", port: server.address().port });
  process.once("SIGTERM", async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    process.exit(0);
  });
} else {
  const trace = {
    mode: "Real Gemini, real MongoDB, two actual backend processes; synthetic conversations",
    model: process.env.GEMINI_MODEL,
    checkedAt: new Date().toISOString(),
    exchanges: [],
    modelInputs: [],
  };
  let database, first, second;
  async function start(uri) {
    const child = fork(fileURLToPath(import.meta.url), ["--serve"], {
      env: { ...process.env, MONGODB_URI: uri },
      stdio: ["ignore", "ignore", "ignore", "ipc"],
    });
    const port = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        child.kill();
        reject(new Error("Backend startup timed out"));
      }, 20000);
      child.on("message", (message) => {
        if (message.type === "model-input")
          trace.modelInputs.push({
            process: child.pid,
            messages: message.messages,
          });
        if (message.type === "ready") {
          clearTimeout(timer);
          resolve(message.port);
        }
      });
      child.once("error", (error) => {
        clearTimeout(timer);
        reject(error);
      });
      child.once("exit", (code) => {
        clearTimeout(timer);
        if (code) reject(new Error(`Backend startup failed (${code})`));
      });
    });
    return { child, base: `http://127.0.0.1:${port}` };
  }
  async function stop(instance) {
    if (!instance || instance.child.exitCode !== null) return;
    const exited = once(instance.child, "exit");
    instance.child.kill();
    await exited;
  }
  async function request(instance, method, route, body, expected) {
    if (method === "POST" && expected === 200)
      await pause(Number(process.env.LIVE_DELAY_MS || 15000));
    const response = await fetch(instance.base + route, {
      method,
      headers: { "Content-Type": "application/json" },
      ...(body && { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(120000),
    });
    const data = await response.json();
    trace.exchanges.push({
      process: instance.child.pid,
      method,
      route,
      request: body,
      status: response.status,
      response: data,
    });
    assert.equal(response.status, expected);
    return data;
  }
  const chat = (instance, id, prompt) =>
    request(
      instance,
      "POST",
      "/api/tutor/chat",
      { conversationId: id, prompt },
      200,
    );
  try {
    database = await MongoMemoryReplSet.create({
      replSet: { count: 1, ip: "127.0.0.1" },
    });
    const uri = database.getUri("live_restart_verification");
    await connectDatabase(uri);
    first = await start(uri);
    await chat(
      first,
      "live-js",
      "My preferred programming language is JavaScript. Remember this for our conversation.",
    );
    await chat(
      first,
      "live-python",
      "My preferred programming language is Python. Remember this for our conversation.",
    );
    assert.equal(trace.modelInputs[1].messages.length, 2);
    assert.ok(
      !JSON.stringify(trace.modelInputs[1].messages).includes("JavaScript"),
    );
    const title = (await Conversation.findById("live-js")).title;
    await stop(first);
    second = await start(uri);
    assert.notEqual(first.child.pid, second.child.pid);
    const js = await chat(
      second,
      "live-js",
      "Which programming language did I tell you I prefer?",
    );
    assert.match(js.response, /JavaScript/i);
    assert.doesNotMatch(js.response, /Python/i);
    const py = await chat(
      second,
      "live-python",
      "Which programming language did I tell you I prefer?",
    );
    assert.match(py.response, /Python/i);
    assert.doesNotMatch(py.response, /JavaScript/i);
    assert.equal(trace.modelInputs[2].messages.length, 4);
    assert.equal(trace.modelInputs[3].messages.length, 4);
    assert.equal((await Conversation.findById("live-js")).title, title);
    await request(second, "GET", "/api/conversations", undefined, 200);
    const history = await request(
      second,
      "GET",
      "/api/conversations/live-js/messages",
      undefined,
      200,
    );
    assert.deepEqual(
      history.messages.map((m) => m.role),
      ["user", "assistant", "user", "assistant"],
    );
    await request(
      second,
      "GET",
      "/api/conversations/missing/messages",
      undefined,
      404,
    );
    await request(
      second,
      "POST",
      "/api/tutor/chat",
      { conversationId: "bad.id", prompt: "Hello" },
      400,
    );
    await request(
      second,
      "POST",
      "/api/tutor/chat",
      { conversationId: "valid", prompt: "" },
      400,
    );
    assert.equal(await Conversation.countDocuments(), 2);
    assert.equal(await Message.countDocuments(), 8);
    trace.records = {
      conversations: await Conversation.find().lean(),
      messages: await Message.find().sort({ createdAt: 1, _id: 1 }).lean(),
    };
    trace.passed = true;
    console.info(
      "Live Gemini restart, isolation, retrieval, ordering and validation checks passed.",
    );
  } catch (error) {
    trace.passed = false;
    trace.failure = error.message;
    process.exitCode = 1;
    console.error(error.message);
  } finally {
    await stop(first);
    await stop(second);
    await writeFile(
      new URL("../week-3/evidence/live-restart-trace.json", import.meta.url),
      JSON.stringify(trace, null, 2) + "\n",
    );
    await mongoose.disconnect();
    await database?.stop();
  }
}
