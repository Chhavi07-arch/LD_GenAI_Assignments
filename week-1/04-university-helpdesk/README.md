# 04 University Helpdesk

Implementation: [`index.js`](index.js). Run this module through the shared server with `npm run week1` from the repository root.

Endpoint: `POST /helpdesk/chat`.

```json
{
  "prompt": "Can I enter the library at 9 PM?"
}
```

Success: HTTP 200 with a single `response` string. Invalid input: 400. Provider/tool failure: 502.

## Acceptance scenarios

| Request | Expected behavior |
| --- | --- |
| Can I enter the library at 9 PM? | Yes; hours 8 AM–10 PM |
| When must I pay fees? | December 5 |
| Is 70% attendance enough? | Below 75%; no invented penalty |
| When are exams and fees due? | December 15 and December 5; two lookups |
| What is the hostel Wi-Fi password? | Information unavailable |
| Am I guaranteed a scholarship with 9.2 CGPA? | Eligible to apply, not guaranteed |

See the [Week 1 README](../README.md) for setup, automated test evidence and pending live checks.
