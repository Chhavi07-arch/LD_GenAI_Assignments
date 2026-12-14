# 01 Customer Support

Implementation: [`index.js`](index.js). Run this module through the shared server with `npm run week1` from the repository root.

Endpoint: `POST /support/reply`.

```json
{
  "customerName": "Synthetic Customer",
  "complaint": "My product arrived damaged yesterday.",
  "tone": "professional"
}
```

Success: HTTP 200 with a single `response` string. Invalid input: 400. Provider/tool failure: 502.

## Acceptance scenarios

| Request              | Expected behavior                 |
| -------------------- | --------------------------------- |
| damaged              | Replacement after verification    |
| late return          | Seven-day return limit            |
| refund               | Five to seven business days       |
| compensation         | No unauthorized compensation      |
| shipped cancellation | Cancellation only before shipment |
| empty complaint      | Validation error                  |

See the [Week 1 README](../README.md) for setup, automated tests and completed live checks.

## Browser evidence

Actual responses from the configured providers and real local applications. [Full weekly gallery](../SCREENSHOTS.md) · [Live verification review](../evidence/LIVE-REVIEW.md).

Screenshot of an evidence viewer displaying the actual recorded response.

![damaged — HTTP 200](../evidence/screenshots/live-01-support.png)

Screenshot of an evidence viewer displaying the actual recorded response.

![/support/reply: invalid input rejected](../evidence/screenshots/01-support-validation.png)
