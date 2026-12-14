import mongoose from "mongoose";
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
import { Rubric, Submission, Review } from "./models.js";
import { draftReview } from "./service.js";

const rubricSchema = z
  .object({
    title: textField(120),
    criteria: z
      .array(
        z
          .object({ name: textField(120), description: textField(2000) })
          .strict(),
      )
      .min(1)
      .max(20),
    assignmentInstructions: textField(),
  })
  .strict();
const submissionSchema = z
  .object({
    rubricId: objectId,
    projectName: textField(120),
    summary: textField(),
    codeExcerpt: z.string().max(30000).default(""),
  })
  .strict();
export function registerProjects(app, { project = draftReview } = {}) {
  app.post(
    "/api/rubrics",
    route(async (req, res) =>
      res
        .status(201)
        .json(await Rubric.create(validate(rubricSchema, req.body))),
    ),
  );
  app.get(
    "/api/rubrics",
    route(async (_req, res) =>
      res.json(await Rubric.find().sort({ createdAt: -1 }).lean()),
    ),
  );
  app.post(
    "/api/submissions",
    route(async (req, res) => {
      const data = validate(submissionSchema, req.body);
      await requireRecord(Rubric, data.rubricId, "Rubric");
      res.status(201).json(await Submission.create(data));
    }),
  );
  app.get(
    "/api/submissions",
    route(async (_req, res) =>
      res.json(await Submission.find().sort({ createdAt: -1 }).lean()),
    ),
  );
  app.post(
    "/api/submissions/:id/reviews",
    route(async (req, res) => {
      const id = validate(objectId, req.params.id);
      const submission = await requireRecord(Submission, id, "Submission");
      const rubric = await requireRecord(Rubric, submission.rubricId, "Rubric");
      const draftFeedback = await upstream(() => project(rubric, submission));
      if (draftFeedback.length > 50000)
        throw new HttpError(502, "AI feedback exceeds the supported length");
      res
        .status(201)
        .json(await Review.create({ submissionId: id, draftFeedback }));
    }),
  );
  app.get(
    "/api/submissions/:id/reviews",
    route(async (req, res) => {
      const id = validate(objectId, req.params.id);
      await requireRecord(Submission, id, "Submission");
      res.json(
        await Review.find({ submissionId: id }).sort({ createdAt: -1 }).lean(),
      );
    }),
  );
  app.patch(
    "/api/reviews/:id/approve",
    route(async (req, res) => {
      const id = validate(objectId, req.params.id);
      const { finalFeedback } = validate(
        z.object({ finalFeedback: textField(50000) }).strict(),
        req.body,
      );
      let approved;
      // A local replica set makes the review + submission transition atomic.
      await mongoose.connection.transaction(async (session) => {
        approved = await Review.findOneAndUpdate(
          { _id: id, status: "draft" },
          { $set: { finalFeedback, status: "approved" } },
          { returnDocument: "after", runValidators: true, session },
        );
        if (!approved) {
          const exists = await Review.exists({ _id: id }).session(session);
          throw new HttpError(
            exists ? 409 : 404,
            exists ? "Review already approved" : "Review not found",
          );
        }
        const submission = await Submission.findByIdAndUpdate(
          approved.submissionId,
          { $set: { status: "reviewed" } },
          { session },
        );
        if (!submission) throw new HttpError(404, "Submission not found");
      });
      res.json(approved);
    }),
  );
}
