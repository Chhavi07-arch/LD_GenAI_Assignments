import { test, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { api } from "../../client-shared/api.js";
import Chat from "../02-multi-chat-frontend/Chat.jsx";
vi.mock("../../client-shared/api.js", () => ({ api: vi.fn() }));
beforeEach(() => {
  vi.resetAllMocks();
  api.mockImplementation(async (path, options) => {
    if (path === "/api/tutor/config") return { storage: "map" };
    if (path === "/api/tutor/chat")
      return {
        conversationId: options.body.conversationId,
        response: `Reply to ${options.body.prompt}`,
      };
    return null;
  });
});
const sent = () =>
  api.mock.calls
    .filter(([path]) => path === "/api/tutor/chat")
    .map(([, options]) => options.body);
async function start() {
  const user = userEvent.setup();
  const view = render(<Chat />);
  await screen.findByRole("button", { name: "Send message" });
  return { user, ...view };
}
async function send(user, text) {
  await user.type(screen.getByLabelText("Your message"), text);
  await user.click(screen.getByRole("button", { name: "Send message" }));
  await screen.findByText(`Reply to ${text}`);
}
test("chat UI: consecutive messages keep one stable UUID", async () => {
  const { user } = await start();
  await send(user, "First question");
  await send(user, "Follow-up");
  expect(sent()).toHaveLength(2);
  expect(sent()[0].conversationId).toBe(sent()[1].conversationId);
  expect(sent()[0].conversationId).toMatch(/^[0-9a-f-]{36}$/);
});
test("chat UI: new chat has new ID and empty transcript; switching restores A", async () => {
  const { user } = await start();
  await send(user, "JavaScript preference");
  await user.click(screen.getByRole("button", { name: "New chat" }));
  expect(
    within(screen.getByRole("log")).queryByText("JavaScript preference"),
  ).not.toBeInTheDocument();
  await send(user, "Python preference");
  expect(sent()[0].conversationId).not.toBe(sent()[1].conversationId);
  await user.click(screen.getByRole("button", { name: /Open chat 1:/ }));
  expect(
    within(screen.getByRole("log")).getByText("Reply to JavaScript preference"),
  ).toBeInTheDocument();
  expect(
    within(screen.getByRole("log")).queryByText("Reply to Python preference"),
  ).not.toBeInTheDocument();
  await send(user, "Follow-up in A");
  expect(sent()[2].conversationId).toBe(sent()[0].conversationId);
});
test("chat UI: loading blocks sending, switching and new chat until origin receives reply", async () => {
  let resolve;
  api.mockImplementation(async (path, options) => {
    if (path === "/api/tutor/config") return { storage: "map" };
    return new Promise((r) => {
      resolve = () =>
        r({
          conversationId: options.body.conversationId,
          response: "Delayed reply",
        });
    });
  });
  const { user } = await start();
  await user.type(screen.getByLabelText("Your message"), "Slow question");
  await user.click(screen.getByRole("button", { name: "Send message" }));
  expect(screen.getByRole("button", { name: "Working…" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "New chat" })).toBeDisabled();
  expect(screen.getByRole("button", { name: /Open chat 1:/ })).toBeDisabled();
  await act(async () => resolve());
  expect(await screen.findByText("Delayed reply")).toBeInTheDocument();
});
test("chat UI: 502 error retains input without a fabricated assistant reply", async () => {
  api.mockImplementation(async (path) => {
    if (path === "/api/tutor/config") return { storage: "map" };
    throw new Error("AI provider unavailable");
  });
  const { user } = await start();
  await user.type(screen.getByLabelText("Your message"), "Retry me");
  await user.click(screen.getByRole("button", { name: "Send message" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "AI provider unavailable",
  );
  expect(screen.getByLabelText("Your message")).toHaveValue("Retry me");
  expect(
    within(screen.getByRole("log")).queryByText("Tutor"),
  ).not.toBeInTheDocument();
});
test("chat UI: whitespace cannot be sent and refresh discards Map UI state", async () => {
  const { user, unmount } = await start();
  await user.type(screen.getByLabelText("Your message"), "   ");
  expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
  expect(sent()).toHaveLength(0);
  await user.clear(screen.getByLabelText("Your message"));
  await send(user, "Original chat");
  const originalId = sent()[0].conversationId;
  unmount();
  const next = await start();
  expect(
    within(screen.getByRole("log")).queryByText("Original chat"),
  ).not.toBeInTheDocument();
  await send(next.user, "Fresh chat");
  expect(sent()[1].conversationId).not.toBe(originalId);
});
test("chat UI: clear calls selected ID and leaves another local transcript intact", async () => {
  const { user } = await start();
  await send(user, "Keep A");
  const a = sent()[0].conversationId;
  await user.click(screen.getByRole("button", { name: "New chat" }));
  await send(user, "Clear B");
  const b = sent()[1].conversationId;
  await user.click(screen.getByRole("button", { name: "Clear selected chat" }));
  await waitFor(() =>
    expect(api).toHaveBeenCalledWith(`/api/tutor/conversations/${b}`, {
      method: "DELETE",
    }),
  );
  await user.click(screen.getByRole("button", { name: /Open chat 1:/ }));
  expect(await screen.findByText("Reply to Keep A")).toBeInTheDocument();
  expect(a).not.toBe(b);
});
test("chat UI: Mongo mode restores saved list and messages after remount", async () => {
  api.mockImplementation(async (path) => {
    if (path === "/api/tutor/config") return { storage: "mongo" };
    if (path === "/api/conversations")
      return [{ id: "saved-chat", title: "Saved JavaScript chat" }];
    if (path === "/api/conversations/saved-chat/messages")
      return {
        conversationId: "saved-chat",
        messages: [
          { role: "user", content: "Saved question" },
          { role: "assistant", content: "Saved answer" },
        ],
      };
    return null;
  });
  await start();
  expect(await screen.findByText("Saved answer")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: /Open chat 1: Saved JavaScript chat/ }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Clear selected chat" }),
  ).not.toBeInTheDocument();
});
test("chat UI: response for another ID is rejected", async () => {
  api.mockImplementation(async (path) =>
    path === "/api/tutor/config"
      ? { storage: "map" }
      : { conversationId: "wrong-id", response: "Wrong chat reply" },
  );
  const { user } = await start();
  await user.type(screen.getByLabelText("Your message"), "Hello");
  await user.click(screen.getByRole("button", { name: "Send message" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "invalid chat response",
  );
  expect(screen.queryByText("Wrong chat reply")).not.toBeInTheDocument();
});
