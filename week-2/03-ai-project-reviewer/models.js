import mongoose from "mongoose";
import { model, reference, stringField } from "../../shared/db.js";
export const Rubric = model(
  "Rubric",
  new mongoose.Schema(
    {
      title: stringField(120),
      criteria: {
        type: [{ name: stringField(120), description: stringField(2000) }],
        validate: (v) => v.length > 0,
      },
      assignmentInstructions: stringField(10000),
    },
    { timestamps: true },
  ),
);
export const Submission = model(
  "Submission",
  new mongoose.Schema(
    {
      rubricId: reference("Rubric"),
      projectName: stringField(120),
      summary: stringField(10000),
      codeExcerpt: { type: String, default: "", maxlength: 30000 },
      status: {
        type: String,
        enum: ["pending", "reviewed"],
        default: "pending",
      },
    },
    { timestamps: true },
  ),
);
export const Review = model(
  "Review",
  new mongoose.Schema(
    {
      submissionId: reference("Submission"),
      draftFeedback: stringField(50000),
      finalFeedback: { type: String, maxlength: 50000 },
      status: { type: String, enum: ["draft", "approved"], default: "draft" },
    },
    { timestamps: true },
  ),
);
