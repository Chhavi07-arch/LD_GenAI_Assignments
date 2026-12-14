import mongoose from "mongoose";
import { model, reference, stringField } from "../../shared/db.js";

// Preserve the StudyPilot StudyGoal / StudyPlan fields and 50,000-character plan limit.
export const StudyGoal = model(
  "StudyGoal",
  new mongoose.Schema(
    {
      subject: stringField(120),
      topics: {
        type: [String],
        required: true,
        validate: (v) => v.length > 0 && v.every((t) => t.trim()),
      },
      deadline: { type: Date, required: true },
      hoursPerDay: { type: Number, required: true, min: 0.5, max: 24 },
      proficiency: {
        type: String,
        enum: ["Beginner", "Intermediate", "Advanced"],
        default: "Beginner",
      },
      status: {
        type: String,
        enum: ["active", "completed"],
        default: "active",
      },
    },
    { timestamps: true },
  ),
);
export const StudyPlan = model(
  "StudyPlan",
  new mongoose.Schema(
    {
      goalId: reference("StudyGoal"),
      title: stringField(120),
      generatedPlan: { type: String, default: "", maxlength: 50000 },
      source: { type: String, enum: ["manual", "ai"], default: "manual" },
      tasks: [
        {
          title: stringField(500),
          completed: { type: Boolean, default: false },
        },
      ],
    },
    { timestamps: true },
  ),
);
