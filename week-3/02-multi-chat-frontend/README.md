# 02 — Multiple-conversation React chat

Run `npm run week3:map` and `npm run ui:week3` in separate terminals from the repository root, then open `http://127.0.0.1:5174`.

`Chat.jsx` creates the initial UUID inside a lazy state initializer. New Chat creates a new UUID in its click handler. State stores `activeId` and local chat records with ID, title and messages. It never generates a new ID per message and never uses localStorage.

Sending captures the originating ID before awaiting the API. Replies are appended only to that ID and mismatched server IDs are rejected. Sending, new-chat creation and selection are disabled while a request is pending. Failed requests retain the composer text, show an error and add no fabricated assistant turn. Clear deletes only the selected Map history and local transcript.

Eight React interaction cases cover stable IDs, new chats and restored transcripts, loading locks, 502 behavior, blank input, refresh, selective clearing, persistent-mode loading and mismatched IDs. Tests use a mocked HTTP layer and are not browser screenshots.

With the Mongo backend, the optional history API integration reloads saved chats on refresh. The UI detects the server mode through `/api/tutor/config`. [Full instructions](../README.md).
