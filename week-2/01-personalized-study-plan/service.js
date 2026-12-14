import { HttpError } from "../../shared/http.js";
import { invokeText } from "../../shared/ai.js";
import { PLANNER_SYSTEM, plannerContext } from "./prompts.js";

const utcDay = (date) =>
  Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
export function studyBudget(goal, now = new Date()) {
  const deadline = new Date(goal.deadline);
  if (!Number.isFinite(deadline.getTime()))
    throw new HttpError(400, "Invalid deadline");
  const days = (utcDay(deadline) - utcDay(now)) / 86400000 + 1;
  if (days < 1 || days > 30)
    throw new HttpError(
      400,
      "Deadline must be today through 29 days from today (1–30 inclusive UTC days)",
    );
  return {
    days,
    availableHours: Number((days * goal.hoursPerDay).toFixed(4)),
    startDate: new Date(utcDay(now)).toISOString().slice(0, 10),
  };
}
export const generatePlan = (goal, budget) =>
  invokeText(PLANNER_SYSTEM, plannerContext(goal, budget));
