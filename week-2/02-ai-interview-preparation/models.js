import mongoose from "mongoose";
import { model, reference, stringField } from "../../shared/db.js";
export const InterviewProfile = model(
  "InterviewProfile",
  new mongoose.Schema(
    {
      role: stringField(120),
      experienceLevel: {
        type: String,
        required: true,
        enum: ["Beginner", "Intermediate", "Advanced"],
      },
      topics: {
        type: [String],
        required: true,
        validate: (v) => v.length > 0 && v.every((t) => t.trim()),
      },
    },
    { timestamps: true },
  ),
);
export const PracticeSet = model(
  "PracticeSet",
  new mongoose.Schema(
    {
      profileId: reference("InterviewProfile"),
      questionsText: stringField(50000),
    },
    { timestamps: true },
  ),
);
export const AnswerReview = model(
  "AnswerReview",
  new mongoose.Schema(
    {
      profileId: reference("InterviewProfile"),
      question: stringField(),
      answer: stringField(20000),
      feedback: stringField(50000),
    },
    { timestamps: true },
  ),
);
