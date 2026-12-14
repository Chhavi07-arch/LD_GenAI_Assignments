# Week 2 — Full-stack AI workspaces

Three labeled applications share a React dashboard, Express server and MongoDB connection. Prompts, models, services, controllers and screens are separate within each assignment folder.

| Assignment                                                     | Screen             | Main behavior                                                     |
| -------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------- |
| [01 Study plans](01-personalized-study-plan/README.md)         | Study plans        | Saved goal → unsaved preview → edited, confirmed plan             |
| [02 Interview practice](02-ai-interview-preparation/README.md) | Interview practice | Saved profile → questions → saved answer feedback                 |
| [03 Project reviews](03-ai-project-reviewer/README.md)         | Project reviews    | Rubric + supplied evidence → draft → explicit instructor approval |

## Run locally

Use Node.js 22.12+ LTS or 24 LTS. From the repository root:

```sh
npm ci
# Configure GEMINI_API_KEY, GEMINI_MODEL and MONGODB_URI in .env.
npm run db
```

Leave the database running. In separate terminals:

```sh
npm run seed:week2
npm run week2
```

```sh
npm run ui:week2
```

Open `http://127.0.0.1:5173`. The development UI proxies `/api` to `127.0.0.1:3000`. Stop another week's API before using the same port. `npm run build:week2` compiles the UI.

`npm run db` downloads and runs a **real MongoDB single-node replica set**, using `mongodb-memory-server` as a local process launcher. Its ignored `.cache/mongodb` directory preserves development data after stopping the process. The matching URI is:

```text
mongodb://127.0.0.1:27018/ld_genai_assignments?replicaSet=genai-rs
```

An existing local replica set also works. A standalone MongoDB server does not support the atomic review-approval transaction. Test databases are temporary and isolated from the configured development database. The first binary download needs internet access. Use synthetic data only; there is no authentication and these servers bind to localhost.

The seed command adds a React goal with Hooks, Routing and Redux, a deadline four UTC dates after today, 1.5 hours/day and Beginner proficiency; Beginner/Advanced interview profiles; and a mock rubric/submission. Re-running the command adds a new sample set.

## API and data behavior

All request bodies use JSON. Invalid fields/IDs return 400, missing records 404, stale preview or repeat approval 409, failed/empty provider output 502, and database failure 500. Error responses contain an `error` string. Plain-text model content is rendered as text, not HTML. API keys are never sent to the browser.

The study goal and plan schemas retain the professor's StudyPilot fields, including the 50,000-character plan limit. UTC day calculations, validation and persistence are JavaScript responsibilities. Gemini receives saved records as context and generates text; it cannot approve reviews or save previews. A confirmed plan is student-approved editable text with `source: "ai"`, not independently attested model output.

Approval conditionally changes a draft review and the associated submission in one MongoDB transaction. Two simultaneous approvals produce one success and one 409. Approved text is separate from the original draft. Generating another draft does not overwrite approved feedback.

## Verification

```sh
npm run test:week2
npx vitest run week-2/tests/ui.test.jsx
npm run build:week2
```

The API suite runs against a real ephemeral MongoDB replica set with **explicit scripted AI services**. Each assignment has at least six tested scenarios, including malformed inputs, missing records and failures. The React interaction tests exercise preview/confirmation, stale-preview clearing, provider-error display and explicit instructor approval using a mocked HTTP layer.

Automated evidence: [API/database tests](evidence/automated-tests.tap), [latest API/database rerun](evidence/final-tests.txt), [HTTP test exchanges](evidence/http-responses.json), and [React interaction tests](evidence/ui-tests.txt). These automated suites use scripted AI providers.

Live evidence: [eight real browser screenshots](SCREENSHOTS.md), [browser HTTP exchanges](evidence/live-browser-responses.json), [saved MongoDB documents](evidence/live-database-snapshot.json), and [review of actual model output](evidence/LIVE-REVIEW.md). The live run generated and confirmed a plan, generated questions and feedback, and saved a review draft before separately editing and approving it. The initial generated interview set contained a React batching mistake; the prompt was improved, the set regenerated and an actual React runtime check added to verify the example.

## Limits and sources

Local single-user exercise; IDs do not establish ownership. Plan confirmation uses the saved goal timestamp to reject stale previews, but is not an idempotent API: repeated independent valid confirmations can create multiple plans. The UI disables confirmation after success. Concurrent goal edits and confirmation are not serialized across processes. History lists are unpaginated.

Assignment source: [professor's Week 2](https://github.com/mrinal1224/L-D-AI-Engineering-2028-A/tree/main/assignments/week-2). StudyGoal/StudyPlan field design is adapted from [StudyPilot](https://github.com/mrinal1224/L-D-AI-Engineering-2028-A/tree/main/level3/study-pilot-ai/server/models). Mongoose 9 is used with the current MongoDB driver; integration tests cover the APIs used here.
