# 03 Career Research

Implementation: [`index.js`](index.js). Run this module through the shared server with `npm run week1` from the repository root.

Endpoint: `POST /career/analyze`.

```json
{
  "targetRole": "Frontend Developer",
  "currentSkills": ["React"],
  "experienceLevel": "Fresher",
  "location": "India"
}
```

Success: HTTP 200 with a single `response` string. Invalid input: 400. Provider/tool failure: 502.

## Acceptance scenarios

| Request                           | Expected behavior                                                       |
| --------------------------------- | ----------------------------------------------------------------------- |
| Frontend Developer India          | Search-backed role/location-specific roadmap and retrieved source links |
| Backend Developer India           | Search-backed role/location-specific roadmap and retrieved source links |
| AI Engineer India                 | Search-backed role/location-specific roadmap and retrieved source links |
| Backend Developer Germany         | Search-backed role/location-specific roadmap and retrieved source links |
| Frontend Developer United Kingdom | Search-backed role/location-specific roadmap and retrieved source links |
| missing role                      | Validation error                                                        |

See the [Week 1 README](../README.md) for setup, automated tests and completed live checks.

## Browser evidence

Actual responses from the configured providers and real local applications. [Full weekly gallery](../SCREENSHOTS.md) · [Live verification review](../evidence/LIVE-REVIEW.md).

Screenshot of an evidence viewer displaying the actual recorded response.

![Frontend Developer India — HTTP 200](../evidence/screenshots/live-13-career.png)

Screenshot of an evidence viewer displaying the actual recorded response.

![Live Tavily search through the application tool](../evidence/screenshots/07-tavily-live-search.png)
