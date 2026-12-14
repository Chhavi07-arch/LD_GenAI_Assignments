import { invokeText } from "../../shared/ai.js";
import {
  INTERVIEWER_SYSTEM,
  EVALUATOR_SYSTEM,
  profileContext,
} from "./prompts.js";
export const generateQuestions = (profile, questionCount) =>
  invokeText(INTERVIEWER_SYSTEM, {
    profile: profileContext(profile),
    questionCount,
  });
export const evaluateAnswer = (profile, question, answer) =>
  invokeText(EVALUATOR_SYSTEM, {
    profile: profileContext(profile),
    question,
    candidateAnswer: answer,
  });
