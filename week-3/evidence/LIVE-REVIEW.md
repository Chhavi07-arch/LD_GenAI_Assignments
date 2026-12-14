# Live Week 3 review

The browser used real Gemini responses for a JavaScript conversation and a separate Python conversation. Returning to the first conversation recalled JavaScript without leaking Python. Clearing the first transcript left the second intact. MongoDB mode reloaded the saved conversation after browser refresh. See [browser HTTP exchanges](live-browser-responses.json) and the [screenshots](../SCREENSHOTS.md).

A separate [live restart trace](live-restart-trace.json) used two actual backend processes against one temporary MongoDB replica set. Two conversations were created before stopping the first process. The second process recalled each conversation's own preference, preserved the original title, and retrieved messages in user/assistant order. The trace records actual model inputs, nine HTTP exchanges, two conversation documents and eight message documents. Invalid IDs, blank prompts and missing-history requests were also checked.

The selected-ID and process-restart checks passed for these samples. This local classroom implementation has no authentication or distributed turn lock; its existing documented scope is unchanged.
