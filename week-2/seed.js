import "dotenv/config";
import mongoose from "mongoose";
import { connectDatabase } from "../shared/db.js";
import { StudyGoal } from "./01-personalized-study-plan/models.js";
import { InterviewProfile } from "./02-ai-interview-preparation/models.js";
import { Rubric, Submission } from "./03-ai-project-reviewer/models.js";
await connectDatabase(process.env.MONGODB_URI);
try {
  const deadline = new Date();
  deadline.setUTCDate(deadline.getUTCDate() + 4);
  deadline.setUTCHours(0, 0, 0, 0);
  const goal = await StudyGoal.create({
    subject: "React",
    topics: ["Hooks", "Routing", "Redux"],
    deadline,
    hoursPerDay: 1.5,
    proficiency: "Beginner",
  });
  await InterviewProfile.insertMany([
    {
      role: "Frontend Developer",
      experienceLevel: "Beginner",
      topics: ["JavaScript", "React", "browser APIs"],
    },
    {
      role: "Frontend Developer",
      experienceLevel: "Advanced",
      topics: ["JavaScript", "React", "browser APIs"],
    },
  ]);
  const rubric = await Rubric.create({
    title: "Express API review",
    assignmentInstructions:
      "Build a validated Express API with clear errors and separate services.",
    criteria: [
      {
        name: "Functionality",
        description: "Required routes supported by evidence.",
      },
      { name: "Validation", description: "Required fields and invalid input." },
      {
        name: "Error handling",
        description: "Upstream and database failure handling.",
      },
      {
        name: "Code organization",
        description: "Routes, prompts, services and models are separated.",
      },
    ],
  });
  await Submission.create({
    rubricId: rubric._id,
    projectName: "Synthetic task tracker",
    summary: "An Express route validates a title before adding a task.",
    codeExcerpt:
      'app.post("/tasks", (req, res) => { if (typeof req.body.title !== "string" || !req.body.title.trim()) return res.status(400).json({error: "Title required"}); res.status(201).json({title: req.body.title.trim()}); });',
  });
  console.info(
    `Synthetic seed added. React goal ID: ${goal._id}. Running this again adds another sample set.`,
  );
} finally {
  await mongoose.disconnect();
}
