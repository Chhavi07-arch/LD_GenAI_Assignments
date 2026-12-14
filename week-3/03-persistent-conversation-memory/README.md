# 03 — Persistent MongoDB conversation history

Start `npm run db`, then `npm run week3:mongo`, and optionally `npm run ui:week3`. Configure the local replica-set URI in `.env`. [Full setup](../README.md).

`Conversation` uses a string `_id`, first-prompt title truncated to 100 characters and timestamps. `Message` has an ObjectId, string `conversationId` reference, user/assistant role, content and timestamps. The compound index is `{conversationId: 1, createdAt: 1, _id: 1}`.

History queries filter by the matching ID, use `lean()`, sort by creation time and ObjectId, and project/map only role/content into model messages. Metadata uses `$setOnInsert` for the original title. The successful pair and metadata are written in one replica-set transaction before the HTTP response is sent. Explicit ObjectIds keep user before assistant when timestamps match.

The list endpoint sorts by latest activity. Message retrieval returns 404 for unknown IDs. Neither retrieval endpoint invokes the model. Database errors remain 500; provider failures remain 502 and write nothing.

Nine tests cover first/second-turn counts, isolation, title retention/truncation, activity order, timestamp ties and index creation, provider failure, rollback, database unavailability, invalid input and a real backend-process restart. The [restart trace](../evidence/restart-trace.json) is captured from two real server processes using a scripted provider and the same MongoDB; [database snapshot](../evidence/database-snapshot.json) contains only synthetic records.

The app has no authentication, pagination, context trimming or distributed turn lock. The MongoDB reference is not an automatic foreign-key constraint. See the week README for these limitations and live Gemini evidence.

## Browser evidence

Actual responses from the configured providers and real local applications. [Full weekly gallery](../SCREENSHOTS.md) · [Live verification review](../evidence/LIVE-REVIEW.md).

Actual MongoDB history is reloaded through the history API.

![Persisted conversation reopened after refresh](../evidence/screenshots/05-persistent-chat-reopened.png)
