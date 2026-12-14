import { z } from "zod";
import {
  route,
  validate,
  textField,
  objectId,
  HttpError,
  upstream,
} from "../../shared/http.js";
import { requireRecord } from "../../shared/db.js";
import { StudyGoal, StudyPlan } from "./models.js";
import { studyBudget, generatePlan } from "./service.js";

const calendarDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      Number.isFinite(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Use an actual UTC calendar date");
const goalSchema = z
  .object({
    subject: textField(120),
    topics: z.array(textField(120)).min(1).max(30),
    deadline: calendarDate,
    hoursPerDay: z.number().finite().min(0.5).max(24),
    proficiency: z.enum(["Beginner", "Intermediate", "Advanced"]),
    status: z.enum(["active", "completed"]).default("active"),
  })
  .strict();
const previewSchema = z.object({ goalId: objectId }).strict();
const confirmSchema = z
  .object({
    goalId: objectId,
    goalVersion: z.iso.datetime(),
    generatedPlan: textField(50000),
  })
  .strict();

export function registerPlans(
  app,
  { plan = generatePlan, now = () => new Date() } = {},
) {
  app.get(
    "/api/goals",
    route(async (_req, res) =>
      res.json(await StudyGoal.find().sort({ updatedAt: -1 }).lean()),
    ),
  );
  app.post(
    "/api/goals",
    route(async (req, res) => {
      const data = validate(goalSchema, req.body);
      studyBudget(data, now());
      res.status(201).json(await StudyGoal.create(data));
    }),
  );
  app.patch(
    "/api/goals/:id",
    route(async (req, res) => {
      const id = validate(objectId, req.params.id);
      const data = validate(goalSchema, req.body);
      studyBudget(data, now());
      const goal = await requireRecord(StudyGoal, id, "Study goal");
      goal.set(data);
      await goal.save();
      res.json(goal);
    }),
  );
  app.get(
    "/api/plans",
    route(async (_req, res) =>
      res.json(await StudyPlan.find().sort({ createdAt: -1 }).lean()),
    ),
  );
  app.post(
    "/api/plans/preview",
    route(async (req, res) => {
      const { goalId } = validate(previewSchema, req.body);
      const goal = await requireRecord(StudyGoal, goalId, "Study goal");
      const budget = studyBudget(goal, now());
      const generatedPlan = await upstream(() => plan(goal, budget));
      if (generatedPlan.length > 50000)
        throw new HttpError(
          502,
          "Generated plan exceeds the supported length; regenerate",
        );
      res.json({
        goalId,
        days: budget.days,
        availableHours: budget.availableHours,
        goalVersion: goal.updatedAt.toISOString(),
        generatedPlan,
      });
    }),
  );
  app.post(
    "/api/plans/confirm",
    route(async (req, res) => {
      const { goalId, goalVersion, generatedPlan } = validate(
        confirmSchema,
        req.body,
      );
      const goal = await requireRecord(StudyGoal, goalId, "Study goal");
      studyBudget(goal, now());
      if (goal.updatedAt.toISOString() !== goalVersion)
        throw new HttpError(409, "Goal changed; generate a fresh preview");
      const saved = await StudyPlan.create({
        goalId,
        title: `${goal.subject} study plan`.slice(0, 120),
        source: "ai",
        generatedPlan,
      });
      res.status(201).json(saved);
    }),
  );
}
