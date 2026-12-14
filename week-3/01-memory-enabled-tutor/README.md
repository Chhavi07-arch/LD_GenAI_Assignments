# 01 — Memory-enabled coding tutor

From the repository root: `npm run demo:memory` demonstrates the three stages with a scripted provider and writes a [sanitized input trace](../evidence/memory-stage-trace.json). `npm run week3:map` starts the real Gemini-backed tutor.

`stage-exercises.js` first sends only system/current messages, then demonstrates a shared array. The shared-array stage deliberately leaks synthetic A history into B; it is never registered as a public route. `memory.js` replaces it with a Map keyed by conversation ID and returns defensive copies.

`POST /api/tutor/chat` accepts `{conversationId, prompt}`. `DELETE /api/tutor/conversations/:id` clears only that ID. Messages are appended only after successful generation. A per-ID queue prevents simultaneous turns or a clear from racing within one server process.

Eight automated cases cover stage differences, A/B isolation, previous-assistant inclusion, current-prompt uniqueness, clear/reuse, fresh-store memory loss, input validation, provider failure and queue recovery/concurrency. [Run instructions and limitations](../README.md).
