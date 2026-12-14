import { test, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { api } from "../../client-shared/api.js";
import Plans from "../01-personalized-study-plan/Plans.jsx";
import Interviews from "../02-ai-interview-preparation/Interviews.jsx";
import Projects from "../03-ai-project-reviewer/Projects.jsx";
vi.mock("../../client-shared/api.js", () => ({ api: vi.fn() }));
beforeEach(() => vi.resetAllMocks());
test("planner UI: preview does not confirm; edited draft saved only by explicit click", async () => {
  const user = userEvent.setup();
  api.mockImplementation(async (path, options) => {
    if (path === "/api/goals")
      return [
        {
          _id: "g1",
          subject: "React",
          topics: ["Hooks"],
          deadline: "2026-12-18T00:00:00Z",
          hoursPerDay: 1.5,
          proficiency: "Beginner",
        },
      ];
    if (path === "/api/plans/preview")
      return {
        goalId: "g1",
        goalVersion: "2026-12-14T00:00:00Z",
        days: 5,
        availableHours: 7.5,
        generatedPlan: "Original draft",
      };
    if (path === "/api/plans/confirm") return { _id: "plan1", ...options.body };
    return [];
  });
  render(<Plans />);
  await screen.findByRole("option", { name: "React" });
  await user.selectOptions(screen.getByLabelText("Saved goal"), "g1");
  await user.click(screen.getByRole("button", { name: "Preview plan" }));
  const draft = await screen.findByLabelText("Plan draft");
  expect(api.mock.calls.some(([p]) => p === "/api/plans/confirm")).toBe(false);
  await user.clear(draft);
  await user.type(draft, "My edited schedule");
  await user.click(
    screen.getByRole("button", { name: "Confirm and save plan" }),
  );
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith("/api/plans/confirm", {
      method: "POST",
      body: {
        goalId: "g1",
        goalVersion: "2026-12-14T00:00:00Z",
        generatedPlan: "My edited schedule",
      },
    }),
  );
  expect(
    await screen.findByRole("button", { name: "Plan saved" }),
  ).toBeDisabled();
});
test("planner UI: switching goals removes stale preview", async () => {
  const user = userEvent.setup();
  api.mockImplementation(async (path) =>
    path === "/api/goals"
      ? [
          {
            _id: "g1",
            subject: "React",
            topics: ["Hooks"],
            deadline: "2026-12-18",
            hoursPerDay: 1.5,
            proficiency: "Beginner",
          },
        ]
      : path === "/api/plans/preview"
        ? { goalId: "g1", generatedPlan: "Draft", days: 5, availableHours: 7.5 }
        : [],
  );
  render(<Plans />);
  await screen.findByRole("option", { name: "React" });
  await user.selectOptions(screen.getByLabelText("Saved goal"), "g1");
  await user.click(screen.getByRole("button", { name: "Preview plan" }));
  await screen.findByLabelText("Plan draft");
  await user.selectOptions(screen.getByLabelText("Saved goal"), "");
  expect(screen.queryByLabelText("Plan draft")).not.toBeInTheDocument();
});
test("interview UI: generated questions display; failed evaluation has error and no fake review", async () => {
  const user = userEvent.setup();
  api.mockImplementation(async (path) => {
    if (path === "/api/profiles")
      return [
        {
          _id: "p1",
          role: "Frontend Developer",
          experienceLevel: "Intermediate",
        },
      ];
    if (path === "/api/practice/generate")
      return { _id: "set1", questionsText: "1. Explain closures." };
    if (path === "/api/practice/review")
      throw new Error("AI provider unavailable");
    return [];
  });
  render(<Interviews />);
  await screen.findByRole("option", { name: /Frontend Developer/ });
  await user.selectOptions(screen.getByLabelText("Practice profile"), "p1");
  await user.click(screen.getByRole("button", { name: "Generate questions" }));
  expect(await screen.findByText("1. Explain closures.")).toBeInTheDocument();
  await user.type(
    screen.getByLabelText("Your answer"),
    "A function retains its lexical scope.",
  );
  await user.click(
    screen.getByRole("button", { name: "Evaluate and save feedback" }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "AI provider unavailable",
  );
  expect(
    screen.getByText("Saved feedback will appear here."),
  ).toBeInTheDocument();
});
test("reviewer UI: draft never auto-approves; edit and explicit approval preserve draft", async () => {
  const user = userEvent.setup();
  api.mockImplementation(async (path, options) => {
    if (path === "/api/submissions")
      return [
        { _id: "s1", projectName: "Synthetic project", status: "pending" },
      ];
    if (path === "/api/submissions/s1/reviews" && options?.method === "POST")
      return {
        _id: "r1",
        status: "draft",
        draftFeedback: "Original AI draft text",
      };
    if (path === "/api/reviews/r1/approve")
      return {
        _id: "r1",
        status: "approved",
        draftFeedback: "Original AI draft text",
        finalFeedback: options.body.finalFeedback,
      };
    return [];
  });
  render(<Projects />);
  await screen.findByRole("option", { name: /Synthetic project/ });
  await user.selectOptions(screen.getByLabelText("Submission"), "s1");
  await user.click(
    screen.getByRole("button", { name: "Generate review draft" }),
  );
  const feedback = await screen.findByLabelText("Final feedback to approve");
  expect(api.mock.calls.some(([p]) => p.includes("/approve"))).toBe(false);
  await user.clear(feedback);
  await user.type(feedback, "Instructor-edited final");
  await user.click(
    screen.getByRole("button", { name: "Approve this feedback" }),
  );
  expect(
    await screen.findByText("Instructor-edited final"),
  ).toBeInTheDocument();
  expect(screen.getByText("Original AI draft text")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Approve this feedback" }),
  ).not.toBeInTheDocument();
});
