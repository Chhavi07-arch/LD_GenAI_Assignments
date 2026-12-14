# Live Week 2 review

The real React dashboard used Gemini and a temporary real MongoDB replica set. Browser-generated HTTP responses are in [live-browser-responses.json](live-browser-responses.json); saved documents are in [live-database-snapshot.json](live-database-snapshot.json).

- Study planner: the goal covers five inclusive UTC dates at 1.5 hours/day (7.5 hours total). The generated plan includes daily learning, timed practice and revision across Hooks, Routing and Redux. The browser check asserted zero saved plans after preview and one after explicit confirmation.
- Interview practice: the saved Intermediate frontend profile generated five questions spanning JavaScript, React and browser APIs. A correct closure answer received accurate core feedback and a concrete improvement suggestion. Questions and feedback were saved and displayed.
- Project reviewer: the generated draft refers to supplied validation code and flags missing list-route, persistence/error-handling and module-organization evidence. The browser check edited and approved the feedback, verified the original draft was unchanged, and saved the review as approved with the submission marked reviewed. This is an exercise of the approval control using synthetic data, not a real instructor assessment.

Reviewing the first interview set exposed a false premise about duplicate React state updates. The generation instructions were refined and the interview set regenerated. The final question asks the candidate to predict batching behavior rather than asserting the incorrect result. A separate [actual React runtime check](react-batching-check.json) confirms that the example's captured-value updates increment once, whereas functional updates increment twice. The initial database snapshot is retained and labeled historical.

These checks validate the recorded workflows and sample outputs. Generated teaching material still needs review; prompt instructions cannot guarantee technical correctness in every future response.
