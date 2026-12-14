# 02 — Interview preparation workspace

Run instructions and evidence: [Week 2](../README.md). Use **Interview practice**.

| Method and path                  | Body / result                                             |
| -------------------------------- | --------------------------------------------------------- |
| `POST /api/profiles`             | `{role, experienceLevel, topics: string[]}` → 201 profile |
| `GET /api/profiles`              | Saved profiles                                            |
| `POST /api/practice/generate`    | `{profileId, questionCount: 1..10}` → 201 PracticeSet     |
| `POST /api/practice/review`      | `{profileId, question, answer}` → 201 AnswerReview        |
| `GET /api/profiles/:id/reviews`  | Profile's saved feedback                                  |
| `GET /api/profiles/:id/practice` | Profile's saved question sets                             |

Experience levels: Beginner, Intermediate, Advanced. Topics must be a nonempty array of nonblank strings. The saved profile is loaded for every call. Generation and evaluation use distinct prompts and plain text. Only successful, nonempty responses are persisted.

This is stateless at the model level: each invocation explicitly receives the saved role/topics and current question/answer. Persisting reviews does not implicitly give a model conversation memory.

Automated cases: profile create/list, requested count and saved difficulty context, invalid count/profile, missing profile, review persistence across new app instances, injection-like text passed as data, blank answers and provider failures with no writes. UI tests cover question display and failure without fabricated feedback. Live questions and feedback were reviewed; automated negative cases remain distinct from those real-model samples.

## Browser evidence

Actual responses from the configured providers and real local applications. [Full weekly gallery](../SCREENSHOTS.md) · [Live verification review](../evidence/LIVE-REVIEW.md).

Actual provider and database results; see check statuses in the manifest.

![Interview practice and feedback](../evidence/screenshots/05-interview-live-feedback.png)
