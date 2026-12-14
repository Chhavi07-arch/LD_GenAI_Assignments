# Verification record

The final local verification used **Node.js 24.24.0**. All data is synthetic. Real Gemini/Tavily calls have not been run because credentials are not configured.

| Suite | Passed | What was exercised |
| --- | ---: | --- |
| Week 1 backend, tools and agent loop | 56 | Six APIs, validation/errors, arithmetic, catalogue filters, real LangChain tools/agent loop with scripted model, search error/source checks |
| Week 2 API/database | 18 | Real MongoDB, previews and confirmations, profiles, persisted feedback, atomic review approval and failures |
| Week 3 Map/stages | 8 | Stateless/shared-array demonstration, isolation, clears, failures and concurrent turns |
| Week 3 MongoDB | 9 | Real persistence, chronological ordering, transactions, retrieval and two actual backend processes across a restart |
| Week 2 React interactions | 4 | Preview versus confirm, stale preview clearing, error display and explicit approval |
| Week 3 React interactions | 8 | Stable UUIDs, new/switch/clear chat, pending requests, errors, refresh and persisted history |
| **Total** | **103** | **All passed** |

Both frontend production builds passed. [Combined React verification log](evidence/final-ui-tests.txt).

The backend suites recorded **123 actual local HTTP exchanges**: 42 Week 1, 46 Week 2, 18 Week 3 Map and 17 Week 3 Mongo. Request/response evidence is stored in each week's `evidence/` folder and explicitly labeled as using scripted AI services. Database tests use temporary real MongoDB replica sets, never the development database configured in `.env`.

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

The first MongoDB binary download requires internet access. No Gemini/Tavily credentials are needed for automated tests. Test execution regenerates synthetic evidence JSON and therefore can change those files locally.

## Still required for final course submission

- Configure Gemini and Tavily in the ignored `.env`, then run the live Week 1 request runner and review real model behavior for every assignment.
- Exercise Week 2 with Gemini and the seeded local database; inspect time budgets, interview feedback and rubric-grounded review drafts.
- Exercise Week 3 with Gemini across two IDs, follow-ups, clears and a backend restart.
- Capture screenshots of real API/UI responses and review returned search links. React DOM tests verify interactions but are not screenshots or a visual browser review.

The code includes production provider integrations; the scripted providers exist only in tests and the explicitly labeled memory-stage exercise. These checks do not establish live model quality, prompt-injection resistance, external API access, or availability of the configured model for a particular key.
