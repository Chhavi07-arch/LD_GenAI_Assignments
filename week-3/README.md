# Week 3 — Conversation memory

The three milestones remain independently runnable. The actual server never uses the deliberately unsafe shared-array exercise.

| Assignment                                                          | Files                                                          | Run command                                |
| ------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------ |
| [01 Memory-enabled tutor](01-memory-enabled-tutor/README.md)        | Stateless/shared-array exercises, Map service, prompt assembly | `npm run demo:memory`; `npm run week3:map` |
| [02 Multiple-chat frontend](02-multi-chat-frontend/README.md)       | React state, stable UUIDs, selection and failure handling      | `npm run ui:week3` with Map backend        |
| [03 Persistent memory](03-persistent-conversation-memory/README.md) | Conversation/Message models, Mongo history and retrieval       | `npm run week3:mongo`                      |

## Run

From the repository root, run `npm ci` and configure `.env`. Gemini is required for live chat. For Assignments 01–02:

```sh
npm run week3:map
# Separate terminal:
npm run ui:week3
```

Open `http://127.0.0.1:5174`. API port is 3000; stop another week's server first. The frontend proxies `/api` to localhost. For Assignment 03, start `npm run db` in another terminal and replace the Map server with `npm run week3:mongo`. Use the local replica-set URI from `.env.example`. `npm run build:week3` compiles the UI.

## API contract

| Method and path                               | Request / response                                                         |
| --------------------------------------------- | -------------------------------------------------------------------------- |
| `POST /api/tutor/chat` (alias `/api/ai/chat`) | `{conversationId, prompt}` → `{conversationId, response}`                  |
| `DELETE /api/tutor/conversations/:id`         | Map mode: clear this conversation, 204                                     |
| `GET /api/tutor/config`                       | `{storage: "map"}` or `{storage: "mongo"}`; used by the UI                 |
| `GET /api/conversations`                      | Mongo mode: array of `{id, title, updatedAt}`, most recently updated first |
| `GET /api/conversations/:id/messages`         | Mongo mode: `{conversationId, messages: [{role, content}]}`                |

IDs must contain 1–100 letters, digits, hyphens or underscores. Prompts are nonblank strings up to 10,000 characters. Invalid input returns 400; unknown persisted conversations return 404; failed/empty model output returns 502; database failures return 500. Retrieval never invokes the model.

```sh
curl -s http://127.0.0.1:3000/api/tutor/chat \
  -H 'Content-Type: application/json' \
  -d '{"conversationId":"chat-a","prompt":"My preferred language is JavaScript."}'
curl -s http://127.0.0.1:3000/api/tutor/chat \
  -H 'Content-Type: application/json' \
  -d '{"conversationId":"chat-a","prompt":"Which language did I mention?"}'
```

## What gives the model memory

Every request is assembled as **system → matching historical user/assistant messages → current user prompt**. The current prompt appears once. Saving rows alone does not make a model remember; the history must be explicitly supplied. Only a successful nonempty response is followed by a stored user/assistant pair.

Map storage is lost on backend restart. React state is lost on browser refresh. MongoDB storage persists across both when the UI reloads the list and selected transcript. The bonus persistent-history UI is implemented; in Map mode, no browser storage or MongoDB is used.

## Verification and evidence

```sh
npm run demo:memory
npm run test:week3
npx vitest run week-3/tests/ui.test.jsx
```

The tests use synthetic conversations and **explicit scripted providers**, not Gemini. Database tests use real MongoDB. Evidence files:

- [Stage comparison](evidence/memory-stage-trace.json): actual model-input construction for stateless, shared-array leakage and isolated Map histories.
- [Map tests](evidence/map-tests.tap) and [HTTP exchanges](evidence/map-http-responses.json).
- [MongoDB tests](evidence/mongo-tests.tap), [HTTP exchanges](evidence/mongo-http-responses.json), and [synthetic database records](evidence/database-snapshot.json).
- [Process restart trace](evidence/restart-trace.json): two actual Node server processes reuse the same database; the second receives the earlier successful turn.
- [React interaction tests](evidence/ui-tests.txt): stable UUIDs, new chats, switching, loading locks, failures, refresh behavior, clearing and saved-history loading.

Each assignment has at least five automated cases, including invalid input and failed responses. Separately, [six real browser screenshots](SCREENSHOTS.md) and [live HTTP exchanges](evidence/live-browser-responses.json) show successful Gemini turns, separate chats, follow-up recall, selective clearing and persisted-history refresh.

The [live process-restart trace](evidence/live-restart-trace.json) uses real Gemini with two actual backend processes and the same temporary MongoDB database. Both conversations retained their own preferences across restart; retrieval order, original titles and negative requests were checked. Run `npm run live:memory` to repeat it. [Live verification review](evidence/LIVE-REVIEW.md).

## Limits

This is a local, single-user classroom app, not an authenticated service. Conversation IDs partition history but do not establish ownership. All histories are unbounded; long chats can exceed model context limits and grow storage costs. No summarization, windowing, RAG or memory library is used.

Same-ID turns and clears are serialized within one server process. Different IDs can proceed independently. There is no distributed lock across multiple backend processes. Mongo mode uses a replica-set transaction so metadata and the successful pair commit together; a failed write rolls back. This is stronger than independent writes but does not solve cross-process turn ordering. The reference field itself is not an enforced foreign key; the application writes metadata and messages together.

Source: [professor's Week 3 assignments](https://github.com/mrinal1224/L-D-AI-Engineering-2028-A/tree/main/assignments/week-3).
