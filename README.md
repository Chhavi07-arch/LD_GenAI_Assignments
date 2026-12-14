# LD GenAI Assignments

Weekly AI Engineering coursework by **Chhavi07-arch**.

Assignment source: [Mrinal Bhattacharya's course repository](https://github.com/mrinal1224/L-D-AI-Engineering-2028-A/tree/main/assignments). Folder names and API contracts follow the professor's weekly roadmap. The fictional university, expense and product data come from the assignment statements.

| Week | Work | Status |
| --- | --- | --- |
| [Week 1](week-1/README.md) | Six Express applications: native Gemini, LangChain, Tavily and custom tools | Implemented; automated checks recorded; live AI checks pending keys |
| [Week 2](week-2/README.md) | Study planner, interview workspace, project review dashboard | Implemented; MongoDB/API/UI checks recorded; live AI checks pending keys |
| [Week 3](week-3/README.md) | Stateless/Map tutor, multiple chats, persistent memory | Implemented; isolation, UI and process-restart checks recorded; live AI checks pending keys |

## Setup

Use Node.js 22.12+ LTS or 24 LTS. Run commands from this repository's root:

```sh
npm ci
cp .env.example .env
# Add your own Gemini and Tavily keys to .env.
npm run week1
```

The server binds to `127.0.0.1:3000`. This is a local classroom project using synthetic data. Dependencies are locked in `package-lock.json`. Keys stay on the server and `.env` is ignored.

`GEMINI_MODEL` is configurable; the example uses the model named in the professor's StudyPilot service. Select a model enabled for your API key. Tests use explicit provider doubles and do not require credentials; normal application routes always use the real SDK/model service.

```sh
npm test
```

See each week's README for endpoints, evidence and limitations. Automated tests do not establish the semantic accuracy of live model responses. Pending live checks and screenshots are listed explicitly rather than reported as completed.

All 12 currently listed assignments have implementations. See [TESTING.md](TESTING.md) for the 103 passing automated checks, build results, sanitized evidence and pending live-model/screenshots checklist. Use `.nvmrc` (`nvm install`, then `nvm use`) for Node 24.
