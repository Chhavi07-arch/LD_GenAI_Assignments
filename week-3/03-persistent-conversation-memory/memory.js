import mongoose from "mongoose";
import { Conversation, Message } from "./models.js";
import { HttpError } from "../../shared/http.js";

export class MongoMemory {
  mode = "mongo";
  async read(conversationId) {
    const rows = await Message.find({ conversationId })
      .sort({ createdAt: 1, _id: 1 })
      .select({ role: 1, content: 1, _id: 0 })
      .lean();
    return rows.map(({ role, content }) => ({ role, content }));
  }
  async append(conversationId, prompt, response) {
    await mongoose.connection.transaction(async (session) => {
      const timestamp = new Date();
      await Conversation.updateOne(
        { _id: conversationId },
        {
          $setOnInsert: { title: prompt.slice(0, 100), createdAt: timestamp },
          $set: { updatedAt: timestamp },
        },
        { upsert: true, session, timestamps: false, runValidators: true },
      );
      // Explicit ObjectIds preserve user/assistant order even with equal timestamps.
      await Message.insertMany(
        [
          {
            _id: new mongoose.Types.ObjectId(),
            conversationId,
            role: "user",
            content: prompt,
            createdAt: timestamp,
            updatedAt: timestamp,
          },
          {
            _id: new mongoose.Types.ObjectId(),
            conversationId,
            role: "assistant",
            content: response,
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ],
        { session, timestamps: false },
      );
    });
  }
  async list() {
    const rows = await Conversation.find()
      .sort({ updatedAt: -1, _id: 1 })
      .select({ title: 1, updatedAt: 1 })
      .lean();
    return rows.map((row) => ({
      id: row._id,
      title: row.title,
      updatedAt: row.updatedAt,
    }));
  }
  async messages(id) {
    if (!(await Conversation.exists({ _id: id })))
      throw new HttpError(404, "Conversation not found");
    return { conversationId: id, messages: await this.read(id) };
  }
}
