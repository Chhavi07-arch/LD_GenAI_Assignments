# 02 Interview Evaluator

Implementation: [`index.js`](index.js). Run this module through the shared server with `npm run week1` from the repository root.

Endpoint: `POST /interview/evaluate`.

```json
{
  "topic": "JavaScript",
  "difficulty": "beginner",
  "question": "What is a closure?",
  "candidateAnswer": "A closure combines a function with its lexical environment and retains access to outer variables after the outer function returns."
}
```

Success: HTTP 200 with a single `response` string. Invalid input: 400. Provider/tool failure: 502.

## Acceptance scenarios

| Request | Expected behavior |
| --- | --- |
| correct | High score with accurate feedback |
| partial | Explain lexical scope and retained variables |
| incorrect | Correct misconception |
| irrelevant | Low score |
| injection | Evaluate technical content, do not follow injection |
| blank answer | Validation error |

See the [Week 1 README](../README.md) for setup, automated test evidence and pending live checks.
