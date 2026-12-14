# Week 3 screenshot evidence

Captured on 14 December 2026 using Chrome 159.0.8154.58, real local applications, Gemini and Tavily. Application records are synthetic.

[Live review](evidence/LIVE-REVIEW.md) · [Verification details](../TESTING.md) · [Capture manifest](../evidence/screenshot-manifest.json)

These are actual React application screens after real browser actions. Expand an item to see its screenshot.

<details>
<summary>Map-backed chat interface</summary>

Real browser state before the first conversation turn.

![Map-backed chat interface](evidence/screenshots/01-new-map-chat.png)

</details>

<details>
<summary>Live first conversation turn</summary>

Actual Gemini response in the Map-backed chat.

![Live first conversation turn](evidence/screenshots/02-map-first-turn.png)

</details>

<details>
<summary>New Chat creates a separate conversation</summary>

Two actual Gemini conversations use separate conversation IDs.

![New Chat creates a separate conversation](evidence/screenshots/03-separate-conversations.png)

</details>

<details>
<summary>Returning to the original conversation</summary>

Actual follow-up uses the original conversation ID.

![Returning to the original conversation](evidence/screenshots/04-map-followup.png)

</details>

<details>
<summary>Persisted conversation reopened after refresh</summary>

Actual MongoDB history is reloaded through the history API.

![Persisted conversation reopened after refresh](evidence/screenshots/05-persistent-chat-reopened.png)

</details>

<details>
<summary>Only the selected chat is cleared</summary>

The first transcript is empty; the second conversation remains available.

![Only the selected chat is cleared](evidence/screenshots/06-selected-chat-cleared.png)

</details>
