import { z } from "zod";
import {
  route,
  validate,
  textField,
  objectId,
  upstream,
  HttpError,
} from "../../shared/http.js";
import { requireRecord } from "../../shared/db.js";
import { InterviewProfile, PracticeSet, AnswerReview } from "./models.js";
import { generateQuestions, evaluateAnswer } from "./service.js";

const profileSchema = z
  .object({
    role: textField(120),
    experienceLevel: z.enum(["Beginner", "Intermediate", "Advanced"]),
    topics: z.array(textField(120)).min(1).max(30),
  })
  .strict();
const generateSchema = z
  .object({
    profileId: objectId,
    questionCount: z.number().int().min(1).max(10),
  })
  .strict();
const reviewSchema = z
  .object({
    profileId: objectId,
    question: textField(),
    answer: textField(20000),
  })
  .strict();
const bounded = async (operation) => {
  const text = await upstream(operation);
  if (text.length > 50000)
    throw new HttpError(502, "AI response exceeds the supported length");
  return text;
};
export function registerInterviews(
  app,
  { questions = generateQuestions, answer = evaluateAnswer } = {},
) {
  app.post(
    "/api/profiles",
    route(async (req, res) =>
      res
        .status(201)
        .json(await InterviewProfile.create(validate(profileSchema, req.body))),
    ),
  );
  app.get(
    "/api/profiles",
    route(async (_req, res) =>
      res.json(await InterviewProfile.find().sort({ createdAt: -1 }).lean()),
    ),
  );
  app.post(
    "/api/practice/generate",
    route(async (req, res) => {
      const { profileId, questionCount } = validate(generateSchema, req.body);
      const profile = await requireRecord(
        InterviewProfile,
        profileId,
        "Interview profile",
      );
      const questionsText = await bounded(() =>
        questions(profile, questionCount),
      );
      res
        .status(201)
        .json(await PracticeSet.create({ profileId, questionsText }));
    }),
  );
  app.post(
    "/api/practice/review",
    route(async (req, res) => {
      const data = validate(reviewSchema, req.body);
      const profile = await requireRecord(
        InterviewProfile,
        data.profileId,
        "Interview profile",
      );
      const feedback = await bounded(() =>
        answer(profile, data.question, data.answer),
      );
      res.status(201).json(await AnswerReview.create({ ...data, feedback }));
    }),
  );
  app.get(
    "/api/profiles/:id/reviews",
    route(async (req, res) => {
      const id = validate(objectId, req.params.id);
      await requireRecord(InterviewProfile, id, "Interview profile");
      res.json(
        await AnswerReview.find({ profileId: id })
          .sort({ createdAt: -1 })
          .lean(),
      );
    }),
  );
  app.get(
    "/api/profiles/:id/practice",
    route(async (req, res) => {
      const id = validate(objectId, req.params.id);
      await requireRecord(InterviewProfile, id, "Interview profile");
      res.json(
        await PracticeSet.find({ profileId: id })
          .sort({ createdAt: -1 })
          .lean(),
      );
    }),
  );
}
