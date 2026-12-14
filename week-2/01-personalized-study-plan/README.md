# 01 — Personalized study plan

Run instructions and test evidence: [Week 2](../README.md). Use the **Study plans** screen.

| Method and path           | Body / result                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------ |
| `POST /api/goals`         | `{subject, topics: string[], deadline: "YYYY-MM-DD", hoursPerDay, proficiency}` → 201 goal |
| `GET /api/goals`          | Saved goals                                                                                |
| `PATCH /api/goals/:id`    | Complete goal fields → updated goal                                                        |
| `POST /api/plans/preview` | `{goalId}` → `{goalId, days, availableHours, goalVersion, generatedPlan}`                  |
| `POST /api/plans/confirm` | `{goalId, goalVersion, generatedPlan}` → 201 saved plan                                    |
| `GET /api/plans`          | Saved plans                                                                                |

Proficiency is Beginner/Intermediate/Advanced. Daily hours are 0.5–24. Calendar days are counted inclusively in UTC: December 14 through December 18 is 5 days, so 1.5 hours/day gives 7.5 total hours. Exactly 1–30 days are supported. Deadline validation is repeated on confirmation.

Preview/regenerate fetches the saved goal and never writes a plan. Editing the selected form clears its preview; save changes with **Update selected goal** before regenerating. Confirmation checks the preview's `goalVersion` against the saved goal's `updatedAt`, validates the edited draft (1–50,000 trimmed characters), and saves without calling Gemini again. A changed goal returns 409 and requires a new preview.

Automated cases: five-day budget, deadline today, past/31-day deadline, preview without writes, edited-text confirmation, stale preview, invalid/unknown ID, invalid date, blank/oversized text and provider failure. UI tests verify explicit confirmation and clearing previews on selection changes. The live five-day plan and its time budget were reviewed; see the live review below.

## Browser evidence

Actual responses from the configured providers and real local applications. [Full weekly gallery](../SCREENSHOTS.md) · [Live verification review](../evidence/LIVE-REVIEW.md).

Unsaved plan generated from the saved goal.

![Live Gemini plan preview](../evidence/screenshots/02-study-plan-preview.png)

Explicit confirmation saved the generated plan.

![Confirmed study plan](../evidence/screenshots/03-study-plan-confirmed.png)
