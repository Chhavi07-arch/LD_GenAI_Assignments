import mongoose from "mongoose";
import { model, stringField } from "../../shared/db.js";
export const Conversation = model(
  "Conversation",
  new mongoose.Schema(
    {
      _id: { type: String, required: true, match: /^[A-Za-z0-9_-]{1,100}$/ },
      title: stringField(100),
    },
    { timestamps: true },
  ),
);
const messageSchema = new mongoose.Schema(
  {
    conversationId: { type: String, ref: "Conversation", required: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: stringField(100000),
  },
  { timestamps: true },
);
messageSchema.index({ conversationId: 1, createdAt: 1, _id: 1 });
export const Message = model("Message", messageSchema);
