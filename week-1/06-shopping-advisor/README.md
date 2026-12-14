# 06 Shopping Advisor

Implementation: [`index.js`](index.js). Run this module through the shared server with `npm run week1` from the repository root.

Endpoint: `POST /shopping/chat`.

```json
{
  "prompt": "Price of MacBook Air?"
}
```

Success: HTTP 200 with a single `response` string. Invalid input: 400. Provider/tool failure: 502.

## Acceptance scenarios

| Request                                                        | Expected behavior                                                       |
| -------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Price of MacBook Air?                                          | Internal lookup INR 90000                                               |
| Laptops under or equal to INR 60000?                           | Lenovo, ASUS, Dell with stock disclosure                                |
| Is Dell Inspiron available?                                    | Out of stock                                                            |
| Recommend an available 16GB laptop within INR 60000.           | ASUS Vivobook                                                           |
| Compare ASUS Vivobook with online prices.                      | Internal lookup + Tavily, retrieved links and configuration uncertainty |
| Recommend a laptop with a mouse and keyboard within INR 60000. | JavaScript bundle calculation, stock and inclusive budget               |
| What is an operating system?                                   | Direct educational answer; no tools needed                              |

See the [Week 1 README](../README.md) for setup, automated tests and completed live checks.

## Browser evidence

Actual responses from the configured providers and real local applications. [Full weekly gallery](../SCREENSHOTS.md) · [Live verification review](../evidence/LIVE-REVIEW.md).

Screenshot of an evidence viewer displaying the actual recorded response.

![Recommend a laptop with a mouse and keyboard within INR 60000. — HTTP 200](../evidence/screenshots/live-37-shopping.png)

Screenshot of an evidence viewer displaying the actual recorded response.

![/shopping/chat: invalid input rejected](../evidence/screenshots/06-shopping-validation.png)
