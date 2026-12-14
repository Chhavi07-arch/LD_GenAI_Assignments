import { baseApp, finishApp } from "../shared/http.js";
import { registerPlans } from "./01-personalized-study-plan/controller.js";
import { registerInterviews } from "./02-ai-interview-preparation/controller.js";
import { registerProjects } from "./03-ai-project-reviewer/controller.js";
export function createApp(services = {}) {
  const app = baseApp();
  registerPlans(app, services);
  registerInterviews(app, services);
  registerProjects(app, services);
  return finishApp(app);
}
