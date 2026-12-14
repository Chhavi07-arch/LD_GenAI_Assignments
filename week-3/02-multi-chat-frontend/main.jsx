import React from "react";
import { createRoot } from "react-dom/client";
import Chat from "./Chat.jsx";
import "../../client-shared/style.css";
function App() {
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">Coding tutor</div>
        <p className="muted">Chhavi · AI Engineering</p>
        <p>Conversation memory, one turn at a time.</p>
        <p className="muted">Week 3 · Synthetic classroom data</p>
      </aside>
      <main className="main">
        <div className="eyebrow">Week 03 / Remember the conversation</div>
        <Chat />
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
