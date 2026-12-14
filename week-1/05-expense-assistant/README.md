# 05 Expense Assistant

Implementation: [`index.js`](index.js). Run this module through the shared server with `npm run week1` from the repository root.

Endpoint: `POST /expenses/chat`.

```json
{
  "prompt": "How much have I spent?"
}
```

Success: HTTP 200 with a single `response` string. Invalid input: 400. Provider/tool failure: 502.

## Acceptance scenarios

| Request | Expected behavior |
| --- | --- |
| How much have I spent? | INR 13500 |
| How much did I spend on food? | INR 2200 |
| Which category is highest? | Shopping, INR 5500 |
| How much budget remains? | INR 6500 |
| Can I spend another INR 8000? | Exceeds remaining budget by INR 1500 |
| How can I reduce expenses? | Advice grounded in category breakdown |
| How much did I spend on rent? | No recorded category |

See the [Week 1 README](../README.md) for setup, automated test evidence and pending live checks.
