import { useEffect, useState } from "react";
import { api } from "../../client-shared/api.js";
import {
  useTask,
  Field,
  ErrorNotice,
  Output,
  splitTopics,
} from "../../client-shared/ui.jsx";
export default function Interviews() {
  const [profiles, setProfiles] = useState([]),
    [selected, setSelected] = useState(""),
    [reviews, setReviews] = useState([]),
    [sets, setSets] = useState([]);
  const [role, setRole] = useState("Frontend Developer"),
    [level, setLevel] = useState("Intermediate"),
    [topics, setTopics] = useState("JavaScript, React, browser APIs");
  const [count, setCount] = useState(5),
    [question, setQuestion] = useState("Explain closures"),
    [answer, setAnswer] = useState("");
  const { busy, error, run, setError } = useTask();
  useEffect(() => {
    let current = true;
    api("/api/profiles")
      .then((data) => {
        if (current) setProfiles(data);
      })
      .catch((e) => {
        if (current) setError(e.message);
      });
    return () => {
      current = false;
    };
  }, []);
  useEffect(() => {
    let current = true;
    setReviews([]);
    setSets([]);
    if (selected)
      Promise.all([
        api(`/api/profiles/${selected}/reviews`),
        api(`/api/profiles/${selected}/practice`),
      ])
        .then(([r, p]) => {
          if (current) {
            setReviews(r);
            setSets(p);
          }
        })
        .catch((e) => {
          if (current) setError(e.message);
        });
    return () => {
      current = false;
    };
  }, [selected]);
  const create = () =>
    run(async () => {
      const p = await api("/api/profiles", {
        method: "POST",
        body: { role, experienceLevel: level, topics: splitTopics(topics) },
      });
      setProfiles(await api("/api/profiles"));
      setSelected(p._id);
    });
  const generate = () =>
    run(async () => {
      const p = await api("/api/practice/generate", {
        method: "POST",
        body: { profileId: selected, questionCount: Number(count) },
      });
      setSets((old) => [p, ...old]);
    });
  const evaluate = () =>
    run(async () => {
      const r = await api("/api/practice/review", {
        method: "POST",
        body: { profileId: selected, question, answer },
      });
      setReviews((old) => [r, ...old]);
    });
  return (
    <>
      <h1>Practice with a purpose</h1>
      <p className="muted">
        Tailored questions and saved feedback for your next interview.
      </p>
      <ErrorNotice error={error} />
      <div className="columns">
        <section>
          <div className="card">
            <h2>Create a practice profile</h2>
            <fieldset disabled={busy}>
              <Field label="Target role">
                <input value={role} onChange={(e) => setRole(e.target.value)} />
              </Field>
              <Field label="Experience level">
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                >
                  {["Beginner", "Intermediate", "Advanced"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Field>
              <Field label="Topics">
                <input
                  value={topics}
                  onChange={(e) => setTopics(e.target.value)}
                />
              </Field>
              <button onClick={create}>Save profile</button>
            </fieldset>
          </div>
          <div className="card">
            <h2>Question practice</h2>
            <fieldset disabled={busy}>
              <Field label="Practice profile">
                <select
                  value={selected}
                  onChange={(e) => {
                    setSelected(e.target.value);
                    setAnswer("");
                  }}
                >
                  <option value="">Choose a profile</option>
                  {profiles.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.role} · {p.experienceLevel}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Question count">
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={count}
                  onChange={(e) => setCount(e.target.value)}
                />
              </Field>
              <button disabled={!selected} onClick={generate}>
                {busy ? "Working…" : "Generate questions"}
              </button>
            </fieldset>
            {sets.map((s) => (
              <Output key={s._id}>{s.questionsText}</Output>
            ))}
          </div>
        </section>
        <section>
          <div className="card">
            <h2>Try an answer</h2>
            <fieldset disabled={busy}>
              <Field label="Interview question">
                <textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                />
              </Field>
              <Field label="Your answer">
                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  maxLength={20000}
                />
              </Field>
              <button
                disabled={!selected || !question.trim() || !answer.trim()}
                onClick={evaluate}
              >
                Evaluate and save feedback
              </button>
            </fieldset>
          </div>
          <div className="card">
            <h2>Feedback history</h2>
            {reviews.length ? (
              reviews.map((r) => (
                <article key={r._id}>
                  <h3>{r.question}</h3>
                  <p className="muted">Answer: {r.answer}</p>
                  <Output>{r.feedback}</Output>
                </article>
              ))
            ) : (
              <p className="empty">Saved feedback will appear here.</p>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
