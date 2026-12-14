# Verification record

Verification on **14 December 2026** used **Node.js 24.24.0**. All application records are synthetic. The live Tavily integration passed; Gemini and Tavily are configured locally. Live generation uses `gemini-3.5-flash-lite`; automated suites continue to use explicit scripted providers.

| Suite                                |  Passed | What was exercised                                                                                                                          |
| ------------------------------------ | ------: | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Week 1 backend, tools and agent loop |      56 | Six APIs, validation/errors, arithmetic, catalogue filters, real LangChain tools/agent loop with scripted model, search error/source checks |
| Week 2 API/database                  |      18 | Real MongoDB, previews and confirmations, profiles, persisted feedback, atomic review approval and failures                                 |
| Week 3 Map/stages                    |       8 | Stateless/shared-array demonstration, isolation, clears, failures and concurrent turns                                                      |
| Week 3 MongoDB                       |       9 | Real persistence, chronological ordering, transactions, retrieval and two actual backend processes across a restart                         |
| Week 2 React interactions            |       4 | Preview versus confirm, stale preview clearing, error display and explicit approval                                                         |
| Week 3 React interactions            |       8 | Stable UUIDs, new/switch/clear chat, pending requests, errors, refresh and persisted history                                                |
| **Total**                            | **103** | **All passed**                                                                                                                              |

Both frontend production builds passed. [Full 103-check rerun](evidence/recheck.txt). After improving the shared form labels, all 12 React checks passed again: [latest React verification log](evidence/browser-ui-tests.txt).

The backend suites recorded **123 actual local HTTP exchanges**: 42 Week 1, 46 Week 2, 18 Week 3 Map and 17 Week 3 Mongo. Request/response evidence is stored in each week's `evidence/` folder and explicitly labeled as using scripted AI services. Database tests use temporary real MongoDB replica sets, never the development database configured in `.env`.

## Live service and browser checks

- Gemini (`gemini-3.5-flash-lite`) and Tavily authenticated successfully. The actual application Tavily tool returned five results in its standalone smoke check.
- Week 1: **38/38 expected HTTP statuses** using real providers, with tool calls and model answers recorded. The initial batch hit the 15-requests-per-minute quota; paced retries completed the cases. A support reply's false escalation claim was corrected by refining its instructions and rerunning all support cases.
- Week 2: real browser actions saved a goal, generated an unsaved plan, explicitly confirmed it, saved an interview profile, generated five questions and answer feedback, and saved/edited/approved a project review. Each of the eight relevant MongoDB collections contains its expected synthetic record. The review's original draft remains separate from approved text.
- Week 3: real browser actions verified two isolated chats, follow-up recall, selective clearing and persisted-history reload. A separate live test restarted the actual backend process and checked both conversations' recall, chronological retrieval and invalid requests: **nine HTTP checks**, two conversations and eight stored messages.
- **59 screenshots** were captured with Chrome 159, with zero uncaught browser JavaScript errors. Week 1 uses an explicitly labeled viewer of actual recorded HTTP exchanges; Weeks 2–3 show the real React applications.

Live evidence and sample-output reviews: [Week 1](week-1/evidence/LIVE-REVIEW.md), [Week 2](week-2/evidence/LIVE-REVIEW.md), [Week 3](week-3/evidence/LIVE-REVIEW.md). Galleries: [Week 1](week-1/SCREENSHOTS.md), [Week 2](week-2/SCREENSHOTS.md), [Week 3](week-3/SCREENSHOTS.md). The [capture manifest](evidence/screenshot-manifest.json) lists screenshots and checked statuses.

The browser checks exposed a form-label association issue, fixed with explicit control IDs. All 12 React checks passed afterward. Live output review also caught an incorrect React batching premise in an interview question. The generation instructions were refined, the set regenerated and an [actual React runtime check](week-2/evidence/react-batching-check.json) confirmed the example's behavior. The [latest 18 Week 2 API/database checks](week-2/evidence/final-tests.txt) passed after updating the review-approval query to Mongoose's supported return-document option.

## Reproduce

```sh
nvm install
nvm use
npm ci
npm test
npm run build:week2
npm run build:week3
npm run demo:memory
```

The first MongoDB binary download requires internet access. Automated tests need no Gemini/Tavily credentials; their provider doubles are explicitly labeled. Test execution regenerates synthetic evidence JSON.

With Gemini and Tavily configured in the ignored `.env`, run the live checks sequentially to limit API traffic:

```sh
npm run live:week1
# If transient failures occur:
npm run live:week1 -- --retry-failed
npm run live:memory
npm run screenshots
```

Live scripts make real provider requests and use a 15-second delay between model-triggering actions by default (`LIVE_DELAY_MS` overrides it). Limits are account-dependent and can still cause failures.

Screenshot capture requires Google Chrome. The default executable path is for macOS; set `SCREENSHOT_BROWSER` for another Chrome/Chromium installation. The script starts localhost APIs, Vite servers and a temporary real MongoDB replica set, then closes them. It never uses the development database. `npm run screenshots -- --week=week-2` refreshes only that week's evidence. Week 1 images display timestamped results from the committed live-response and Tavily-smoke JSON files.

## What this verification establishes

The recorded requests, successful state transitions, sample model outputs and database persistence were checked. HTTP success alone does not establish every answer's correctness. Search links passed the retrieved-URL provenance guard, and selected sources were spot-checked; exact job availability and every external claim were not independently verified. Prompts cannot guarantee correctness or resistance to every injection attempt. This remains a local classroom application using synthetic records and the documented single-user limitations.
