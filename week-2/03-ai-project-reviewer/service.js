import { invokeText } from "../../shared/ai.js";
import { REVIEWER_SYSTEM, reviewContext } from "./prompts.js";
export const draftReview = (rubric, submission) =>
  invokeText(REVIEWER_SYSTEM, reviewContext(rubric, submission));
