import { useEffect, useState } from "react";
import { api } from "../../client-shared/api.js";
import {
  useTask,
  Field,
  ErrorNotice,
  Output,
  splitTopics,
} from "../../client-shared/ui.jsx";
const initialGoal = () => ({
  subject: "React",
  topics: "Hooks, Routing, Redux",
  deadline: new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10),
  hoursPerDay: 1.5,
  proficiency: "Beginner",
});
export default function Plans() {
  const [goals, setGoals] = useState([]),
    [plans, setPlans] = useState([]),
    [selected, setSelected] = useState("");
  const [form, setForm] = useState(initialGoal),
    [preview, setPreview] = useState(null),
    [draft, setDraft] = useState(""),
    [saved, setSaved] = useState(false);
  const { busy, error, run, setError } = useTask();
  const savedGoal = goals.find((goal) => goal._id === selected);
  const unsavedChanges =
    savedGoal &&
    (form.subject.trim() !== savedGoal.subject ||
      JSON.stringify(splitTopics(form.topics)) !==
        JSON.stringify(savedGoal.topics) ||
      form.deadline !== savedGoal.deadline.slice(0, 10) ||
      Number(form.hoursPerDay) !== savedGoal.hoursPerDay ||
      form.proficiency !== savedGoal.proficiency);
  useEffect(() => {
    let current = true;
    Promise.all([api("/api/goals"), api("/api/plans")])
      .then(([g, p]) => {
        if (current) {
          setGoals(g);
          setPlans(p);
        }
      })
      .catch((e) => {
        if (current) setError(e.message);
      });
    return () => {
      current = false;
    };
  }, []);
  const resetPreview = () => {
    setPreview(null);
    setDraft("");
    setSaved(false);
  };
  const choose = (id) => {
    setSelected(id);
    resetPreview();
    const goal = goals.find((g) => g._id === id);
    setForm(
      goal
        ? {
            subject: goal.subject,
            topics: goal.topics.join(", "),
            deadline: goal.deadline.slice(0, 10),
            hoursPerDay: goal.hoursPerDay,
            proficiency: goal.proficiency,
          }
        : initialGoal(),
    );
  };
  const change = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    resetPreview();
  };
  const saveGoal = (editing) =>
    run(async () => {
      const goal = await api(
        editing ? `/api/goals/${selected}` : "/api/goals",
        {
          method: editing ? "PATCH" : "POST",
          body: {
            ...form,
            topics: splitTopics(form.topics),
            hoursPerDay: Number(form.hoursPerDay),
          },
        },
      );
      setGoals(await api("/api/goals"));
      setSelected(goal._id);
      resetPreview();
    });
  const generate = () =>
    run(async () => {
      const result = await api("/api/plans/preview", {
        method: "POST",
        body: { goalId: selected },
      });
      setPreview(result);
      setDraft(result.generatedPlan);
      setSaved(false);
    });
  const confirm = () =>
    run(async () => {
      await api("/api/plans/confirm", {
        method: "POST",
        body: {
          goalId: preview.goalId,
          goalVersion: preview.goalVersion,
          generatedPlan: draft,
        },
      });
      setSaved(true);
      setPlans(await api("/api/plans"));
    });
  return (
    <>
      <h1>A plan that fits your time</h1>
      <p className="muted">
        Save a goal, preview a schedule, then decide what to keep.
      </p>
      <ErrorNotice error={error} />
      <div className="columns">
        <section className="card">
          <h2>Your study goal</h2>
          <fieldset disabled={busy}>
            <Field label="Saved goal">
              <select value={selected} onChange={(e) => choose(e.target.value)}>
                <option value="">Create a new goal</option>
                {goals.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.subject}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Subject">
              <input
                value={form.subject}
                onChange={(e) => change("subject", e.target.value)}
                maxLength={120}
              />
            </Field>
            <Field label="Topics, separated by commas">
              <input
                value={form.topics}
                onChange={(e) => change("topics", e.target.value)}
              />
            </Field>
            <Field label="Deadline (UTC date)">
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => change("deadline", e.target.value)}
              />
            </Field>
            <Field label="Hours per day">
              <input
                type="number"
                min="0.5"
                max="24"
                step="0.5"
                value={form.hoursPerDay}
                onChange={(e) => change("hoursPerDay", e.target.value)}
              />
            </Field>
            <Field label="Proficiency">
              <select
                value={form.proficiency}
                onChange={(e) => change("proficiency", e.target.value)}
              >
                {["Beginner", "Intermediate", "Advanced"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>
            <div className="actions">
              <button onClick={() => saveGoal(false)}>Save new goal</button>
              {selected && (
                <button className="secondary" onClick={() => saveGoal(true)}>
                  Update selected goal
                </button>
              )}
            </div>
            {unsavedChanges && (
              <p className="muted">
                Update the selected goal before generating a new preview.
              </p>
            )}
            <button disabled={!selected || unsavedChanges} onClick={generate}>
              {busy
                ? "Working…"
                : preview
                  ? "Regenerate preview"
                  : "Preview plan"}
            </button>
          </fieldset>
        </section>
        <section>
          <div className="card">
            <h2>Preview and edit</h2>
            {preview ? (
              <>
                <p>
                  {preview.days} inclusive days · {preview.availableHours}{" "}
                  available hours
                </p>
                <Field label="Plan draft">
                  <textarea
                    rows={12}
                    maxLength={50000}
                    value={draft}
                    disabled={busy || saved}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                </Field>
                <button
                  disabled={busy || saved || !draft.trim()}
                  onClick={confirm}
                >
                  {saved ? "Plan saved" : "Confirm and save plan"}
                </button>
                <p className="muted">
                  This saves your approved, editable text. Previewing does not
                  save a plan.
                </p>
              </>
            ) : (
              <p className="empty">Your next study plan will appear here.</p>
            )}
          </div>
          <div className="card">
            <h2>Saved plans</h2>
            {plans
              .filter((p) => !selected || p.goalId === selected)
              .map((p) => (
                <article key={p._id}>
                  <h3>{p.title}</h3>
                  <Output>{p.generatedPlan}</Output>
                </article>
              ))}
            {!plans.length && <p className="muted">No plans saved yet.</p>}
          </div>
        </section>
      </div>
    </>
  );
}
