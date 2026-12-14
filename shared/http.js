import express from "express";
import { z } from "zod";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const textField = (max = 10000) => z.string().trim().min(1).max(max);
export const promptSchema = z.object({ prompt: textField() }).strict();
export const objectId = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Expected a MongoDB ObjectId");
export const conversationId = z
  .string()
  .regex(
    /^[A-Za-z0-9_-]{1,100}$/,
    "Use 1–100 letters, digits, underscores or hyphens",
  );
export const validate = (schema, value) => {
  const result = schema.safeParse(value);
  if (!result.success)
    throw new HttpError(
      400,
      result.error.issues
        .map((i) => `${i.path.join(".") || "request"}: ${i.message}`)
        .join("; "),
    );
  return result.data;
};
export const route = (handler) => (req, res, next) =>
  Promise.resolve()
    .then(() => handler(req, res))
    .catch(next);
export function baseApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "256kb" }));
  app.get("/health", (_req, res) => res.json({ status: "ok" }));
  return app;
}
export function finishApp(app) {
  app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
  app.use((error, _req, res, _next) => {
    if (error.type === "entity.parse.failed")
      return res.status(400).json({ error: "Malformed JSON" });
    if (error.type === "entity.too.large")
      return res.status(413).json({ error: "Request body too large" });
    const status = error instanceof HttpError ? error.status : 500;
    res
      .status(status)
      .json({
        error:
          status === 500
            ? "Database or application operation failed"
            : error.message,
      });
  });
  return app;
}
export async function upstream(operation) {
  try {
    const value = await operation();
    if (typeof value !== "string" || !value.trim())
      throw new Error("Empty provider response");
    return value.trim();
  } catch (cause) {
    const error = new HttpError(
      502,
      "AI provider or required tool unavailable; please retry",
    );
    error.cause = cause; // Retain server-side diagnostics; the HTTP handler returns only the safe message.
    throw error;
  }
}
