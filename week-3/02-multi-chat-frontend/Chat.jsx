import { useEffect, useState } from "react";
import { api } from "../../client-shared/api.js";
import { ErrorNotice, Field } from "../../client-shared/ui.jsx";

const newChat = () => ({
  id: crypto.randomUUID(),
  title: "New chat",
  messages: [],
  loaded: true,
});
function initialState() {
  const chat = newChat();
  return { chats: [chat], activeId: chat.id };
}
export default function Chat() {
  const [state, setState] = useState(initialState);
  const [mode, setMode] = useState("map"),
    [ready, setReady] = useState(false),
    [pending, setPending] = useState(false);
  const [prompt, setPrompt] = useState(""),
    [error, setError] = useState("");
  const active = state.chats.find((chat) => chat.id === state.activeId);
  const disabled = pending || !ready;
  useEffect(() => {
    let mounted = true;
    async function load() {
      const config = await api("/api/tutor/config");
      if (!mounted) return;
      setMode(config.storage);
      if (config.storage === "mongo") {
        const chats = await api("/api/conversations");
        if (!mounted) return;
        if (chats.length) {
          const first = await api(`/api/conversations/${chats[0].id}/messages`);
          if (!mounted) return;
          setState({
            activeId: chats[0].id,
            chats: chats.map((chat, i) => ({
              ...chat,
              loaded: i === 0,
              messages: i === 0 ? first.messages : [],
            })),
          });
        }
      }
      if (mounted) setReady(true);
    }
    load().catch((e) => {
      if (mounted) setError(`${e.message}. Reload to retry connecting.`);
    });
    return () => {
      mounted = false;
    };
  }, []);
  function createChat() {
    if (disabled) return;
    const chat = newChat();
    setState((old) => ({ activeId: chat.id, chats: [...old.chats, chat] }));
    setPrompt("");
    setError("");
  }
  async function selectChat(chat) {
    if (disabled) return;
    setError("");
    setPrompt("");
    if (mode === "mongo" && !chat.loaded) {
      setPending(true);
      try {
        const result = await api(`/api/conversations/${chat.id}/messages`);
        setState((old) => ({
          activeId: chat.id,
          chats: old.chats.map((c) =>
            c.id === chat.id
              ? { ...c, messages: result.messages, loaded: true }
              : c,
          ),
        }));
      } catch (e) {
        setError(e.message);
      } finally {
        setPending(false);
      }
    } else setState((old) => ({ ...old, activeId: chat.id }));
  }
  async function send(event) {
    event.preventDefault();
    const text = prompt.trim();
    if (!text || disabled) return;
    const originId = state.activeId;
    setPending(true);
    setError("");
    try {
      const result = await api("/api/tutor/chat", {
        method: "POST",
        body: { conversationId: originId, prompt: text },
      });
      if (
        result.conversationId !== originId ||
        typeof result.response !== "string" ||
        !result.response.trim()
      )
        throw new Error("The server returned an invalid chat response");
      setState((old) => ({
        ...old,
        chats: old.chats.map((chat) =>
          chat.id === originId
            ? {
                ...chat,
                title: chat.messages.length ? chat.title : text.slice(0, 100),
                messages: [
                  ...chat.messages,
                  { role: "user", content: text },
                  { role: "assistant", content: result.response },
                ],
              }
            : chat,
        ),
      }));
      setPrompt("");
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  async function clear() {
    if (disabled || mode !== "map") return;
    const id = state.activeId;
    setPending(true);
    setError("");
    try {
      await api(`/api/tutor/conversations/${id}`, { method: "DELETE" });
      setState((old) => ({
        ...old,
        chats: old.chats.map((chat) =>
          chat.id === id ? { ...chat, title: "New chat", messages: [] } : chat,
        ),
      }));
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <h1>One topic. One conversation.</h1>
      <p className="muted">
        {mode === "mongo"
          ? "Saved chats reopen after a refresh or server restart."
          : "Chats stay separate while this page is open. Refreshing starts a new local list; restarting the server clears its memory."}
      </p>
      <ErrorNotice error={error} />
      <div className="chat-layout">
        <aside className="card">
          <button onClick={createChat} disabled={disabled}>
            New chat
          </button>
          <nav
            className="chat-list"
            aria-label="Conversations"
            style={{ marginTop: "1rem" }}
          >
            {state.chats.map((chat, i) => (
              <button
                className={chat.id === state.activeId ? "" : "secondary"}
                aria-current={chat.id === state.activeId ? "true" : undefined}
                aria-label={`Open chat ${i + 1}: ${chat.title}`}
                disabled={disabled}
                onClick={() => selectChat(chat)}
                key={chat.id}
              >
                {chat.title.slice(0, 45)}
              </button>
            ))}
          </nav>
        </aside>
        <section className="card">
          <div className="row">
            <h2>{active?.title}</h2>
            {mode === "map" && (
              <button
                className="secondary"
                disabled={disabled || !active?.messages.length}
                onClick={clear}
              >
                Clear selected chat
              </button>
            )}
          </div>
          <div
            className="transcript"
            role="log"
            aria-label="Chat transcript"
            aria-live="polite"
          >
            {active?.messages.length ? (
              active.messages.map((message, i) => (
                <article className={`message ${message.role}`} key={i}>
                  <strong>{message.role === "user" ? "You" : "Tutor"}</strong>
                  {message.content}
                </article>
              ))
            ) : (
              <p className="empty">
                Ask a coding question, then follow up on the example.
              </p>
            )}
          </div>
          <form onSubmit={send}>
            <Field label="Your message">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={disabled}
                maxLength={10000}
                placeholder="Explain closures with a small JavaScript example…"
              />
            </Field>
            <button type="submit" disabled={disabled || !prompt.trim()}>
              {pending ? "Working…" : ready ? "Send message" : "Connecting…"}
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
