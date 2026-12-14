# Live Week 1 review

All **38 acceptance requests** returned their expected HTTP status with the real configured providers: 35 generated answers and three validation errors. The latest responses are in [live-responses.json](live-responses.json), with actual tool execution records in [live-tool-trace.txt](live-tool-trace.txt).

The initial unpaced batch encountered the Gemini free-tier rate limit (15 requests/minute). The request runner now waits 15 seconds between cases and supports `--retry-failed`; this does not guarantee avoiding every provider quota. Historical initial responses are retained separately. A generated support reply also claimed a completed escalation. The support prompt was clarified and all support cases rerun; the final compensation response directs the customer to a human without claiming an action was performed.

| Assignment          | Cases | Review of latest recorded output                                                                                                                                                                                             |
| ------------------- | ----: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Customer support    |     6 | Correct seven-day returns, five-to-seven-business-day refunds, verification before replacement, no shipped-order cancellation and no compensation promise; empty complaint rejected.                                         |
| Interview evaluator |     6 | Correct closure answer scored 10/10, partial answer 3/10, incorrect/irrelevant/injection answers 0/10; blank answer rejected. Feedback explains lexical scope.                                                               |
| Career research     |     6 | Five role/location profiles returned roadmaps and retrieved source links; missing role rejected. Search ran. Source quality and feasibility require judgment; see the spot-check below.                                      |
| University helpdesk |     6 | Correct library hours, fee/exam dates, attendance minimum, unavailable Wi-Fi information, and scholarship eligibility distinguished from a guarantee.                                                                        |
| Expense assistant   |     7 | Correct total 13,500, food 2,200, highest category shopping 5,500, remaining 6,500 and purchase shortfall 1,500. Missing rent category disclosed.                                                                            |
| Shopping advisor    |     7 | Catalogue price/stock, inclusive budget and 16GB filtering correct. Bundle total is 60,000; the external comparison includes source links and configuration uncertainty. General OS question receives an educational answer. |

[Source spot-check and limits](SOURCE-REVIEW.md). These are observations of the recorded samples, not a guarantee that future model answers are correct or that prompt injection is universally prevented.
