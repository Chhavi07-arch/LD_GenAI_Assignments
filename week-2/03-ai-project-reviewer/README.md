# 03 — Project submission review dashboard

Run instructions and evidence: [Week 2](../README.md). Use **Project reviews**. A local MongoDB replica set is required for approval transactions.

| Method and path                     | Body / result                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------- |
| `POST /api/rubrics`                 | `{title, criteria: [{name, description}], assignmentInstructions}` → 201 rubric |
| `GET /api/rubrics`                  | Saved rubrics                                                                   |
| `POST /api/submissions`             | `{rubricId, projectName, summary, codeExcerpt?}` → 201 pending submission       |
| `GET /api/submissions`              | Saved submissions                                                               |
| `POST /api/submissions/:id/reviews` | `{}` → 201 draft Review                                                         |
| `GET /api/submissions/:id/reviews`  | All drafts and approved reviews                                                 |
| `PATCH /api/reviews/:id/approve`    | `{finalFeedback}` → approved Review; repeat approval gives 409                  |

The rubric and untrusted submission evidence are separately labeled in the prompt. Feedback must discuss each criterion, missing evidence and actionable improvements without invented grades, test executions or repository inspections. Empty code excerpts are allowed and must be described as missing evidence.

Drafting does not approve anything. **Approve this feedback** is a separate instructor action. It atomically saves `finalFeedback`, marks the review approved and marks the submission reviewed, retaining `draftFeedback`. Additional drafts can be generated without changing an approved record.

Automated cases: summary-only context, draft persistence, explicit edited approval, repeat/concurrent approval, missing references, invalid criteria, empty feedback, failed generation and new drafts preserving approval. React tests verify that drafting never triggers approval and that edited final text is saved separately. The live draft was checked against the supplied snippet and saved rubric; see the live review below.

## Browser evidence

Actual responses from the configured providers and real local applications. [Full weekly gallery](../SCREENSHOTS.md) · [Live verification review](../evidence/LIVE-REVIEW.md).

Live model output prior to the separate approval action.

![Generated review remains a draft](../evidence/screenshots/07-project-draft.png)

The verification exercises the approval control; this is not an actual instructor assessment.

![Approval transition with synthetic data](../evidence/screenshots/08-project-approved.png)
