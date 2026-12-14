import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import Plans from "../01-personalized-study-plan/Plans.jsx";
import Interviews from "../02-ai-interview-preparation/Interviews.jsx";
import Projects from "../03-ai-project-reviewer/Projects.jsx";
import "../../client-shared/style.css";
function App() {
  const [page, setPage] = useState("plans");
  const pages = {
    plans: ["Study plans", Plans],
    interviews: ["Interview practice", Interviews],
    projects: ["Project reviews", Projects],
  };
  const Screen = pages[page][1];
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">Study workspace</div>
        <p className="muted">Chhavi · AI Engineering</p>
        <nav className="nav" aria-label="Assignments">
          {Object.entries(pages).map(([id, [label]]) => (
            <button
              key={id}
              className={page === id ? "active" : ""}
              onClick={() => setPage(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        <p className="muted">Week 2 · Synthetic classroom data</p>
      </aside>
      <main className="main">
        <div className="eyebrow">Week 02 / Build with context</div>
        <Screen key={page} />
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
