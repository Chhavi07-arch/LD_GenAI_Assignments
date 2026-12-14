# LD GenAI Assignments

Weekly AI Engineering coursework by **Chhavi07-arch**.

Assignment source: [Mrinal Bhattacharya's course repository](https://github.com/mrinal1224/L-D-AI-Engineering-2028-A/tree/main/assignments). Folder names and API contracts follow the professor's weekly roadmap. The fictional university, expense and product data come from the assignment statements.

| Week                       | Work                                                                        | Verification                                                         |
| -------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [Week 1](week-1/README.md) | Six Express applications: native Gemini, LangChain, Tavily and custom tools | 38 live acceptance cases; 45 screenshots                             |
| [Week 2](week-2/README.md) | Study planner, interview workspace, project review dashboard                | Live generation, MongoDB saves and approval; 8 screenshots           |
| [Week 3](week-3/README.md) | Stateless/Map tutor, multiple chats, persistent memory                      | Live isolation, clearing, refresh and process restart; 6 screenshots |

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

All **12 assignments across three weeks** are implemented. **103 automated checks passed**, both frontend production builds passed, and live Gemini/Tavily workflows were verified with synthetic data. The repository includes **59 real browser screenshots**, linked from each assignment.

Screenshot galleries: [Week 1](week-1/SCREENSHOTS.md), [Week 2](week-2/SCREENSHOTS.md), [Week 3](week-3/SCREENSHOTS.md). See [TESTING.md](TESTING.md) for actual provider responses, database evidence, sample-output reviews and reproduction commands. Automated provider doubles are labeled separately from live results.

Use `.nvmrc` (`nvm install`, then `nvm use`) for Node 24. Live scripts use the ignored local `.env`; no API keys are committed. Model responses and external search results can vary and should be reviewed before relying on them.
