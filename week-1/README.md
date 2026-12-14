# Week 1 — SDK, LangChain and tools

Six separate assignment modules share an Express server and reusable provider clients.

| Assignment                                       | POST endpoint         | Implementation                                                      |
| ------------------------------------------------ | --------------------- | ------------------------------------------------------------------- |
| [01 Customer support](01-customer-support)       | `/support/reply`      | Native `@google/genai`, authoritative policies and tone validation  |
| [02 Interview evaluator](02-interview-evaluator) | `/interview/evaluate` | `ChatGoogle.invoke`, rubric and optional reference answer           |
| [03 Career research](03-career-research)         | `/career/analyze`     | `createAgent` + Tavily, required actual tool execution              |
| [04 University helpdesk](04-university-helpdesk) | `/helpdesk/chat`      | Custom university lookup, multiple policy topics                    |
| [05 Expense assistant](05-expense-assistant)     | `/expenses/chat`      | Four tools, JavaScript calculations and proposed-purchase shortfall |
| [06 Shopping advisor](06-shopping-advisor)       | `/shopping/chat`      | Three catalogue tools + Tavily + optional bundle calculator         |

## Run

From the repository root: `npm ci`, populate `.env` from `.env.example`, then `npm run week1`. Customer support, interview, university and expenses require Gemini. Career and shopping also need Tavily configured. No database is used.

All successes return `{"response":"final text"}`. Invalid input gives 400; failed/empty upstream responses give 502. Credentials and internal error details are never returned. Request text is length-limited and malformed JSON is rejected.

```sh
curl -s http://127.0.0.1:3000/support/reply \
  -H 'Content-Type: application/json' \
  -d '{"customerName":"Synthetic Customer","complaint":"My item arrived damaged yesterday.","tone":"professional"}'
curl -s http://127.0.0.1:3000/interview/evaluate \
  -H 'Content-Type: application/json' \
  -d '{"topic":"JavaScript","difficulty":"beginner","question":"What is a closure?","candidateAnswer":"A function retains access to its lexical environment."}'
curl -s http://127.0.0.1:3000/career/analyze \
  -H 'Content-Type: application/json' \
  -d '{"targetRole":"Backend Developer","currentSkills":["JavaScript"],"experienceLevel":"Fresher","location":"India"}'
curl -s http://127.0.0.1:3000/helpdesk/chat \
  -H 'Content-Type: application/json' -d '{"prompt":"When are exams and fees due?"}'
curl -s http://127.0.0.1:3000/expenses/chat \
  -H 'Content-Type: application/json' -d '{"prompt":"Can I spend another INR 8000?"}'
curl -s http://127.0.0.1:3000/shopping/chat \
  -H 'Content-Type: application/json' -d '{"prompt":"Recommend an available 16GB laptop within INR 60000."}'
```

Support tones: professional/friendly/apologetic. Career accepts an empty `currentSkills` array and optional `weeksAvailable` (1–12, default 4). Other field contracts are documented beside each module and in [requests.json](requests.json).

## Verification and evidence

`npm run test:week1` tests all six endpoints with at least seven scenarios each: valid input, missing fields, incorrect fields, malformed JSON, provider failure, empty output and oversized text. Provider outputs in these HTTP tests are **scripted test doubles**, not Gemini results.

Additional tests execute the actual Zod tools, verify reference totals (13,500 spent / 6,500 remaining), inclusive prices, RAM filtering, zero stock, duplicate bundle items and final-message extraction. Agent integration tests execute the real `createAgent` loop and actual tools using a scripted model. Their terminal records demonstrate tool execution, not live model selection quality.

Recorded output: [evidence/automated-tests.tap](evidence/automated-tests.tap) and [actual HTTP test exchanges](evidence/http-responses.json), explicitly labeled scripted provider responses. Search errors returned as successful tool-message objects are rejected; final search citations are checked against retrieved URL fields. This validates URL provenance, not whether a source supports every claim.

All **38 live acceptance requests passed their expected HTTP statuses**, with real Gemini and Tavily. [Live responses](evidence/live-responses.json), [actual tool execution trace](evidence/live-tool-trace.txt), [review of sample behavior](evidence/LIVE-REVIEW.md), [source spot-check](evidence/SOURCE-REVIEW.md), and [45 screenshots](SCREENSHOTS.md).

Run `npm run live:week1` to repeat the cases. The runner defaults to a 15-second pause between requests to reduce free-tier rate-limit failures. After a failed run, `npm run live:week1 -- --retry-failed` retries only mismatched statuses. `--path=/support/reply` reruns a selected endpoint while retaining other recorded results. `LIVE_DELAY_MS` adjusts pacing. Rate limits can still cause 502 responses; initial failures are retained separately from the final passing evidence. API success does not establish every generated claim's correctness.

## What JavaScript enforces versus what the model does

JavaScript validates requests and tool inputs, calculates amounts and filters, enforces required lookup execution, and extracts only final assistant text. The model selects tools and explains results. Policy adherence, source relevance and resistance to prompt injection still require live review; prompts are not a guarantee. Missing facts should remain unknown. University deadlines have no specified year; shopping configurations are incomplete, so exact external model comparisons are unsupported.

No data is changed by the tools. All catalogue and expense records are fictional. Agents have bounded steps and timeouts, and no cross-request conversation memory. Tool logs contain only this exercise's synthetic arguments; do not use real private data.

References: [professor's Week 1](https://github.com/mrinal1224/L-D-AI-Engineering-2028-A/tree/main/assignments/week-1), [LangChain ChatGoogle](https://docs.langchain.com/oss/javascript/integrations/chat/google), [LangChain agents](https://docs.langchain.com/oss/javascript/langchain/agents).
