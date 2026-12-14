import "dotenv/config";
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { createServer as createViteServer } from "vite";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { connectDatabase } from "../shared/db.js";
import { createApp as week1App } from "../week-1/app.js";
import { createApp as week2App } from "../week-2/app.js";
import { createApp as week3App } from "../week-3/app.js";
import { MapMemory } from "../week-3/01-memory-enabled-tutor/memory.js";
import { MongoMemory } from "../week-3/03-persistent-conversation-memory/memory.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const hasGemini = Boolean(
  process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY,
);
const selectedWeek = process.argv
  .find((arg) => arg.startsWith("--week="))
  ?.slice(7);
if (selectedWeek)
  assert.ok(
    ["week-1", "week-2", "week-3"].includes(selectedWeek),
    "Use --week=week-1, week-2 or week-3",
  );
const previousManifest = selectedWeek
  ? JSON.parse(
      await readFile(
        path.join(root, "evidence/screenshot-manifest.json"),
        "utf8",
      ),
    )
  : null;
const checkWeek = (check) =>
  check.week ||
  (/^\/api\/(tutor|conversations)/.test(check.route)
    ? "week-3"
    : check.route.startsWith("/api/")
      ? "week-2"
      : "week-1");
const manifest = {
  capturedAt: new Date().toISOString(),
  browser: "",
  mode: "Real local applications, real HTTP and MongoDB, synthetic classroom records; no mocked AI",
  geminiConfigured: hasGemini,
  captures:
    previousManifest?.captures.filter(
      (item) => !item.file.startsWith(selectedWeek + "/"),
    ) || [],
  checks:
    previousManifest?.checks.filter(
      (item) => checkWeek(item) !== selectedWeek,
    ) || [],
  browserErrors: [],
};
const liveExchanges = [];
let activeWeek;
const activeServers = new Set();
const activeVite = new Set();
let browser, database;

async function startApi(app) {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  activeServers.add(server);
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}
async function startUi(configFile, base) {
  const vite = await createViteServer({
    configFile: path.join(root, configFile),
    server: {
      host: "127.0.0.1",
      port: 0,
      proxy: { "/api": base },
    },
  });
  await vite.listen();
  activeVite.add(vite);
  return { vite, url: `http://127.0.0.1:${vite.httpServer.address().port}` };
}
async function stopUi(vite) {
  await vite.close();
  activeVite.delete(vite);
}
async function stopApi(server) {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  activeServers.delete(server);
}
async function screenshot(page, week, filename, title, description) {
  const file = `${week}/evidence/screenshots/${filename}.png`;
  await mkdir(path.dirname(path.join(root, file)), { recursive: true });
  if (week === "week-3") {
    const messages = page.getByRole("log").locator(".message");
    if (await messages.count()) await messages.last().scrollIntoViewIfNeeded();
  }
  await page.screenshot({
    path: path.join(root, file),
    fullPage: true,
    animations: "disabled",
  });
  manifest.captures.push({
    file,
    title,
    description,
    capturedAt: new Date().toISOString(),
  });
  console.info(`Captured ${file}`);
}
const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
async function captureResponse(page, week, filename, title, exchange) {
  // This is an evidence viewer of an actual response, not a mock of the app UI.
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
  body{margin:0;background:#eff3f6;color:#153243;font:18px system-ui;padding:45px}main{max-width:1200px;margin:auto;background:white;border-radius:16px;padding:35px}h1{font-size:30px}p{color:#516a79}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f4f7f9;padding:24px;border-radius:10px;font:16px ui-monospace,monospace;line-height:1.55}.tag{font-size:13px;text-transform:uppercase;letter-spacing:2px;color:#267970}</style></head><body><main><div class="tag">Actual request / response evidence</div><h1>${escape(title)}</h1><p>Captured ${escape(new Date().toISOString())} · Synthetic classroom input · No generated mock response</p><pre>${escape(JSON.stringify(exchange, null, 2))}</pre></main></body></html>`);
  await screenshot(
    page,
    week,
    filename,
    title,
    "Screenshot of an evidence viewer displaying the actual recorded response.",
  );
}
async function clickRequest(page, label, route, method = "POST") {
  if (
    hasGemini &&
    /preview|generate|practice\/review|\/reviews$|tutor\/chat/.test(route)
  )
    await pause(Number(process.env.LIVE_DELAY_MS || 15000));
  const [response] = await Promise.all([
    page.waitForResponse(
      (res) =>
        new URL(res.url()).pathname === route &&
        res.request().method() === method,
      { timeout: 120000 },
    ),
    page.getByRole("button", { name: label, exact: true }).click(),
  ]);
  const body = response.status() === 204 ? null : await response.json();
  liveExchanges.push({
    week: activeWeek,
    method,
    route,
    request: response.request().postDataJSON(),
    status: response.status(),
    response: body,
    checkedAt: new Date().toISOString(),
  });
  manifest.checks.push({ method, route, status: response.status() });
  return { status: response.status(), body };
}
async function expectUiText(page, text) {
  await page.getByText(text, { exact: false }).first().waitFor();
}
async function captureWeek1(page) {
  const { server, base } = await startApi(week1App());
  const cases = [
    [
      "01-support-validation",
      "/support/reply",
      {
        customerName: "Synthetic Customer",
        complaint: "",
        tone: "professional",
      },
    ],
    [
      "02-interview-validation",
      "/interview/evaluate",
      {
        topic: "JavaScript",
        difficulty: "beginner",
        question: "What is a closure?",
        candidateAnswer: "",
      },
    ],
    [
      "03-career-validation",
      "/career/analyze",
      { currentSkills: [], experienceLevel: "Fresher", location: "India" },
    ],
    ["04-helpdesk-validation", "/helpdesk/chat", { prompt: "" }],
    ["05-expenses-validation", "/expenses/chat", { prompt: "" }],
    ["06-shopping-validation", "/shopping/chat", { prompt: "" }],
  ];
  for (const [name, route, body] of cases) {
    const response = await fetch(base + route, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, 400);
    const exchange = {
      method: "POST",
      route,
      request: body,
      status: response.status,
      response: await response.json(),
    };
    manifest.checks.push({ method: "POST", route, status: response.status });
    await captureResponse(
      page,
      "week-1",
      name,
      `${route}: invalid input rejected`,
      exchange,
    );
  }
  const tavily = JSON.parse(
    await readFile(
      path.join(root, "week-1/evidence/tavily-smoke.json"),
      "utf8",
    ),
  );
  await captureResponse(
    page,
    "week-1",
    "07-tavily-live-search",
    "Live Tavily search through the application tool",
    tavily,
  );
  if (hasGemini) {
    const recorded = JSON.parse(
      await readFile(
        path.join(root, "week-1/evidence/live-responses.json"),
        "utf8",
      ),
    );
    for (const [index, result] of recorded.results.entries()) {
      const endpoint = result.path.split("/")[1];
      await captureResponse(
        page,
        "week-1",
        `live-${String(index + 1).padStart(2, "0")}-${endpoint}`,
        `${result.name} — HTTP ${result.status}`,
        result,
      );
    }
  }
  await stopApi(server);
}
async function captureWeek2(page) {
  activeWeek = "week-2";
  const { server, base } = await startApi(week2App());
  const { vite, url } = await startUi("week-2/client/vite.config.js", base);
  await page.goto(url);
  await page
    .getByRole("heading", { name: "A plan that fits your time" })
    .waitFor();
  const goal = await clickRequest(page, "Save new goal", "/api/goals");
  assert.equal(goal.status, 201);
  await page
    .getByLabel("Saved goal", { exact: true })
    .selectOption(goal.body._id);
  await screenshot(
    page,
    "week-2",
    "01-study-goal-saved",
    "Study goal saved in MongoDB",
    "Real React screen after creating the synthetic React goal.",
  );
  const preview = await clickRequest(
    page,
    "Preview plan",
    "/api/plans/preview",
  );
  if (hasGemini)
    assert.equal(preview.status, 200, "Live plan generation failed");
  if (preview.status === 200) {
    assert.equal(
      await mongoose.connection.collection("studyplans").countDocuments(),
      0,
      "Preview must not save a plan",
    );
    await page.getByLabel("Plan draft").waitFor();
    await screenshot(
      page,
      "week-2",
      "02-study-plan-preview",
      "Live Gemini plan preview",
      "Unsaved plan generated from the saved goal.",
    );
    const confirmed = await clickRequest(
      page,
      "Confirm and save plan",
      "/api/plans/confirm",
    );
    assert.equal(confirmed.status, 201);
    assert.equal(
      await mongoose.connection.collection("studyplans").countDocuments(),
      1,
    );
    await page
      .getByRole("button", { name: "Plan saved", exact: true })
      .waitFor();
    await screenshot(
      page,
      "week-2",
      "03-study-plan-confirmed",
      "Confirmed study plan",
      "Explicit confirmation saved the generated plan.",
    );
  } else {
    assert.equal(preview.status, 502);
    await page.getByRole("alert").waitFor();
    await screenshot(
      page,
      "week-2",
      "02-plan-provider-error",
      "Plan generation reports provider unavailability",
      "Actual 502 state; successful live generation is not verified by this screenshot.",
    );
  }
  await page
    .getByRole("button", { name: "Interview practice", exact: true })
    .click();
  const profile = await clickRequest(page, "Save profile", "/api/profiles");
  assert.equal(profile.status, 201);
  await page.getByLabel("Practice profile").selectOption(profile.body._id);
  await screenshot(
    page,
    "week-2",
    "04-interview-profile-saved",
    "Interview profile saved",
    "Real profile creation persisted to the temporary MongoDB database.",
  );
  if (hasGemini) {
    const practice = await clickRequest(
      page,
      "Generate questions",
      "/api/practice/generate",
    );
    assert.equal(practice.status, 201, "Live interview generation failed");
    if (practice.status === 201) {
      await expectUiText(page, practice.body.questionsText);
      await page
        .getByLabel("Your answer", { exact: true })
        .fill(
          "A closure is a function together with its lexical environment. It retains access to outer variables even after the outer function returns.",
        );
      const review = await clickRequest(
        page,
        "Evaluate and save feedback",
        "/api/practice/review",
      );
      assert.equal(review.status, 201, "Live interview feedback failed");
      if (review.status === 201) await expectUiText(page, review.body.feedback);
      await screenshot(
        page,
        "week-2",
        "05-interview-live-feedback",
        "Interview practice and feedback",
        "Actual provider and database results; see check statuses in the manifest.",
      );
    }
  }
  await page
    .getByRole("button", { name: "Project reviews", exact: true })
    .click();
  const rubric = await clickRequest(page, "Save rubric", "/api/rubrics");
  assert.equal(rubric.status, 201);
  await page
    .getByLabel("Rubric", { exact: true })
    .selectOption(rubric.body._id);
  await page
    .getByLabel("Code excerpt (optional)")
    .fill(
      'app.post("/tasks", (req, res) => { if (typeof req.body.title !== "string" || !req.body.title.trim()) return res.status(400).json({error: "Title required"}); res.status(201).json({title: req.body.title.trim()}); });',
    );
  const submission = await clickRequest(
    page,
    "Save submission",
    "/api/submissions",
  );
  assert.equal(submission.status, 201);
  await page
    .getByLabel("Submission", { exact: true })
    .selectOption(submission.body._id);
  await screenshot(
    page,
    "week-2",
    "06-project-submission-saved",
    "Rubric and project submission saved",
    "Real dashboard with synthetic code evidence and a pending submission.",
  );
  if (hasGemini) {
    const review = await clickRequest(
      page,
      "Generate review draft",
      `/api/submissions/${submission.body._id}/reviews`,
    );
    assert.equal(review.status, 201, "Live project review failed");
    if (review.status === 201) {
      await page.getByLabel("Final feedback to approve").waitFor();
      await screenshot(
        page,
        "week-2",
        "07-project-draft",
        "Generated review remains a draft",
        "Live model output prior to the separate approval action.",
      );
      await page
        .getByLabel("Final feedback to approve")
        .fill(
          review.body.draftFeedback +
            "\n\nVerification note: Review the suggested changes before submission.",
        );
      const approved = await clickRequest(
        page,
        "Approve this feedback",
        `/api/reviews/${review.body._id}/approve`,
        "PATCH",
      );
      assert.equal(approved.status, 200);
      assert.equal(approved.body.draftFeedback, review.body.draftFeedback);
      assert.notEqual(approved.body.finalFeedback, approved.body.draftFeedback);
      await expectUiText(page, "Instructor-approved feedback");
      await screenshot(
        page,
        "week-2",
        "08-project-approved",
        "Approval transition with synthetic data",
        "The verification exercises the approval control; this is not an actual instructor assessment.",
      );
    }
  }
  const records = {};
  for (const name of [
    "studygoals",
    "studyplans",
    "interviewprofiles",
    "practicesets",
    "answerreviews",
    "rubrics",
    "submissions",
    "reviews",
  ]) {
    records[name] = await mongoose.connection.collection(name).find().toArray();
  }
  await writeFile(
    path.join(root, "week-2/evidence/live-database-snapshot.json"),
    JSON.stringify(
      {
        mode: "Live Gemini with real temporary MongoDB; synthetic data",
        records,
      },
      null,
      2,
    ) + "\n",
  );
  await stopUi(vite);
  await stopApi(server);
}
async function sendChat(page, prompt) {
  await page.getByLabel("Your message").fill(prompt);
  const response = await clickRequest(page, "Send message", "/api/tutor/chat");
  if (hasGemini)
    assert.equal(response.status, 200, "Live chat generation failed");
  if (response.status === 200) {
    await page.getByRole("log").locator(".message.assistant").last().waitFor();
    assert.ok(
      (await page.getByRole("log").textContent()).includes(
        response.body.response,
      ),
    );
  } else await page.getByRole("alert").waitFor();
  return response;
}
async function captureWeek3(page) {
  activeWeek = "week-3";
  const map = await startApi(week3App({ store: new MapMemory() }));
  const mapUi = await startUi(
    "week-3/02-multi-chat-frontend/vite.config.js",
    map.base,
  );
  await page.goto(mapUi.url);
  await page
    .getByRole("button", { name: "Send message", exact: true })
    .waitFor();
  await screenshot(
    page,
    "week-3",
    "01-new-map-chat",
    "Map-backed chat interface",
    "Real browser state before the first conversation turn.",
  );
  const first = await sendChat(
    page,
    "My preferred language is JavaScript. Explain closures with a small example.",
  );
  await screenshot(
    page,
    "week-3",
    first.status === 200 ? "02-map-first-turn" : "02-map-provider-error",
    first.status === 200
      ? "Live first conversation turn"
      : "Chat reports provider unavailability",
    first.status === 200
      ? "Actual Gemini response in the Map-backed chat."
      : "Actual 502 response; no fabricated assistant message is added.",
  );
  await page.getByRole("button", { name: "New chat", exact: true }).click();
  if (hasGemini && first.status === 200)
    await sendChat(
      page,
      "My preferred language is Python. Explain a simple function.",
    );
  await screenshot(
    page,
    "week-3",
    "03-separate-conversations",
    "New Chat creates a separate conversation",
    hasGemini
      ? "Two actual Gemini conversations use separate conversation IDs."
      : "Real local chat collection; successful model turns require Gemini.",
  );
  await page.getByRole("button", { name: /Open chat 1:/ }).click();
  if (hasGemini && first.status === 200) {
    const followup = await sendChat(
      page,
      "Which language did I tell you I prefer?",
    );
    assert.equal(followup.body.conversationId, first.body.conversationId);
    assert.match(followup.body.response, /JavaScript/i);
    assert.doesNotMatch(followup.body.response, /Python/i);
    await screenshot(
      page,
      "week-3",
      "04-map-followup",
      "Returning to the original conversation",
      "Actual follow-up uses the original conversation ID.",
    );
  }
  if (hasGemini && first.status === 200) {
    const cleared = await clickRequest(
      page,
      "Clear selected chat",
      `/api/tutor/conversations/${first.body.conversationId}`,
      "DELETE",
    );
    assert.equal(cleared.status, 204);
    await expectUiText(
      page,
      "Ask a coding question, then follow up on the example.",
    );
    await screenshot(
      page,
      "week-3",
      "06-selected-chat-cleared",
      "Only the selected chat is cleared",
      "The first transcript is empty; the second conversation remains available.",
    );
    await page.getByRole("button", { name: /Open chat 2:/ }).click();
    assert.ok((await page.getByRole("log").textContent()).includes("Python"));
  }
  await stopUi(mapUi.vite);
  await stopApi(map.server);
  const persistent = await startApi(week3App({ store: new MongoMemory() }));
  const mongoUi = await startUi(
    "week-3/02-multi-chat-frontend/vite.config.js",
    persistent.base,
  );
  await page.goto(mongoUi.url);
  await page
    .getByRole("button", { name: "Send message", exact: true })
    .waitFor();
  if (hasGemini) {
    const saved = await sendChat(
      page,
      "My preferred language is JavaScript. Please remember it in this conversation.",
    );
    if (saved.status === 200) {
      await page.reload();
      await page
        .getByRole("log")
        .locator(".message.assistant")
        .last()
        .waitFor();
      assert.ok(
        (await page.getByRole("log").textContent()).includes(
          saved.body.response,
        ),
      );
      await screenshot(
        page,
        "week-3",
        "05-persistent-chat-reopened",
        "Persisted conversation reopened after refresh",
        "Actual MongoDB history is reloaded through the history API.",
      );
    }
  } else
    await screenshot(
      page,
      "week-3",
      "05-persistent-chat-ready",
      "MongoDB chat interface",
      "Real persistent-mode UI; no successful AI conversation is claimed while Gemini is unconfigured.",
    );
  await stopUi(mongoUi.vite);
  await stopApi(persistent.server);
}

try {
  browser = await chromium.launch({
    executablePath:
      process.env.SCREENSHOT_BROWSER ||
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
  });
  manifest.browser = browser.version();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1050 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror", (error) => manifest.browserErrors.push(error.message));
  if (!selectedWeek || selectedWeek === "week-1") await captureWeek1(page);
  database = await MongoMemoryReplSet.create({
    replSet: { count: 1, ip: "127.0.0.1" },
  });
  await connectDatabase(database.getUri("screenshot_verification"));
  if (!selectedWeek || selectedWeek === "week-2") await captureWeek2(page);
  if (!selectedWeek || selectedWeek === "week-3") await captureWeek3(page);
  assert.equal(
    manifest.browserErrors.length,
    0,
    "Uncaught browser errors occurred",
  );
  manifest.completed = true;
} catch (error) {
  manifest.completed = false;
  manifest.failure = error.message;
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mkdir(path.join(root, "evidence"), { recursive: true });
  await writeFile(
    path.join(root, "evidence/screenshot-manifest.json"),
    JSON.stringify(manifest, null, 2) + "\n",
  );
  for (const week of ["week-2", "week-3"]) {
    if (selectedWeek && selectedWeek !== week) continue;
    await writeFile(
      path.join(root, `${week}/evidence/live-browser-responses.json`),
      JSON.stringify(
        {
          mode: "Actual HTTP exchanges from real browser actions; no mocked providers",
          results: liveExchanges.filter((item) => item.week === week),
        },
        null,
        2,
      ) + "\n",
    );
  }
  for (const vite of activeVite) await vite.close();
  for (const server of activeServers) await stopApi(server);
  await browser?.close();
  await mongoose.disconnect();
  await database?.stop();
}
