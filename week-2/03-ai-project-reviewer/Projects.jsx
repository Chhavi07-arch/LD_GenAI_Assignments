import { useEffect, useState } from "react";
import { api } from "../../client-shared/api.js";
import {
  useTask,
  Field,
  ErrorNotice,
  Output,
} from "../../client-shared/ui.jsx";
export const defaultCriteria = [
  {
    name: "Functionality",
    description: "Required features supported by supplied evidence.",
  },
  {
    name: "Validation",
    description: "Validate request fields and reject invalid input.",
  },
  {
    name: "Error handling",
    description: "Handle upstream and database errors without false success.",
  },
  {
    name: "Code organization",
    description: "Separate routes, services, prompts and models.",
  },
];
function ReviewCard({ review, onApprove, busy }) {
  const [feedback, setFeedback] = useState(review.draftFeedback);
  return (
    <article className="card">
      <div className="row">
        <h3>Review</h3>
        <span className="badge">{review.status}</span>
      </div>
      <h3>Original AI draft</h3>
      <Output>{review.draftFeedback}</Output>
      {review.status === "approved" ? (
        <>
          <h3>Instructor-approved feedback</h3>
          <Output>{review.finalFeedback}</Output>
        </>
      ) : (
        <>
          <Field label="Final feedback to approve">
            <textarea
              rows={7}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              maxLength={50000}
              disabled={busy}
            />
          </Field>
          <button
            disabled={busy || !feedback.trim()}
            onClick={() => onApprove(review._id, feedback)}
          >
            Approve this feedback
          </button>
        </>
      )}
    </article>
  );
}
export default function Projects() {
  const [rubrics, setRubrics] = useState([]),
    [rubricId, setRubricId] = useState(""),
    [submissions, setSubmissions] = useState([]),
    [selected, setSelected] = useState(""),
    [reviews, setReviews] = useState([]);
  const [title, setTitle] = useState("Express project rubric"),
    [instructions, setInstructions] = useState(
      "Build a validated Express API with clear errors and separate service modules.",
    ),
    [criteria, setCriteria] = useState(defaultCriteria);
  const [name, setName] = useState("Synthetic task tracker"),
    [summary, setSummary] = useState(
      "An Express task API with create and list routes.",
    ),
    [code, setCode] = useState("");
  const { busy, error, run, setError } = useTask();
  useEffect(() => {
    let current = true;
    Promise.all([api("/api/rubrics"), api("/api/submissions")])
      .then(([r, s]) => {
        if (current) {
          setRubrics(r);
          setSubmissions(s);
        }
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
    if (selected)
      api(`/api/submissions/${selected}/reviews`)
        .then((r) => {
          if (current) setReviews(r);
        })
        .catch((e) => {
          if (current) setError(e.message);
        });
    return () => {
      current = false;
    };
  }, [selected]);
  const saveRubric = () =>
    run(async () => {
      const r = await api("/api/rubrics", {
        method: "POST",
        body: { title, criteria, assignmentInstructions: instructions },
      });
      setRubrics(await api("/api/rubrics"));
      setRubricId(r._id);
    });
  const saveSubmission = () =>
    run(async () => {
      const s = await api("/api/submissions", {
        method: "POST",
        body: { rubricId, projectName: name, summary, codeExcerpt: code },
      });
      setSubmissions(await api("/api/submissions"));
      setSelected(s._id);
    });
  const generate = () =>
    run(async () => {
      const r = await api(`/api/submissions/${selected}/reviews`, {
        method: "POST",
        body: {},
      });
      setReviews((old) => [r, ...old]);
    });
  const approve = (id, finalFeedback) =>
    run(async () => {
      const r = await api(`/api/reviews/${id}/approve`, {
        method: "PATCH",
        body: { finalFeedback },
      });
      setReviews((old) => old.map((item) => (item._id === id ? r : item)));
      setSubmissions(await api("/api/submissions"));
    });
  return (
    <>
      <h1>Evidence first. Instructor approved.</h1>
      <p className="muted">
        Review synthetic project excerpts against a saved rubric.
      </p>
      <ErrorNotice error={error} />
      <div className="columns">
        <section>
          <div className="card">
            <h2>Save a rubric</h2>
            <fieldset disabled={busy}>
              <Field label="Rubric title">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </Field>
              <Field label="Assignment instructions">
                <textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                />
              </Field>
              {criteria.map((criterion, i) => (
                <div key={i}>
                  <Field label={`Criterion ${i + 1} name`}>
                    <input
                      value={criterion.name}
                      onChange={(e) =>
                        setCriteria((old) =>
                          old.map((c, j) =>
                            j === i ? { ...c, name: e.target.value } : c,
                          ),
                        )
                      }
                    />
                  </Field>
                  <Field label={`Criterion ${i + 1} description`}>
                    <textarea
                      value={criterion.description}
                      onChange={(e) =>
                        setCriteria((old) =>
                          old.map((c, j) =>
                            j === i ? { ...c, description: e.target.value } : c,
                          ),
                        )
                      }
                    />
                  </Field>
                  {criteria.length > 1 && (
                    <button
                      className="secondary"
                      onClick={() =>
                        setCriteria((old) => old.filter((_, j) => j !== i))
                      }
                    >
                      Remove criterion {i + 1}
                    </button>
                  )}
                </div>
              ))}
              <div className="actions">
                <button
                  className="secondary"
                  disabled={criteria.length >= 20}
                  onClick={() =>
                    setCriteria((old) => [
                      ...old,
                      { name: "", description: "" },
                    ])
                  }
                >
                  Add criterion
                </button>
              </div>
              <button onClick={saveRubric}>Save rubric</button>
            </fieldset>
          </div>
          <div className="card">
            <h2>Add a synthetic submission</h2>
            <fieldset disabled={busy}>
              <Field label="Rubric">
                <select
                  value={rubricId}
                  onChange={(e) => setRubricId(e.target.value)}
                >
                  <option value="">Choose a rubric</option>
                  {rubrics.map((r) => (
                    <option value={r._id} key={r._id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Project name">
                <input value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Project summary">
                <textarea
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                />
              </Field>
              <Field label="Code excerpt (optional)">
                <textarea
                  rows={8}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  maxLength={30000}
                />
              </Field>
              <button disabled={!rubricId} onClick={saveSubmission}>
                Save submission
              </button>
            </fieldset>
          </div>
        </section>
        <section>
          <div className="card">
            <h2>Review dashboard</h2>
            <fieldset disabled={busy}>
              <Field label="Submission">
                <select
                  value={selected}
                  onChange={(e) => setSelected(e.target.value)}
                >
                  <option value="">Choose a submission</option>
                  {submissions.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.projectName} · {s.status}
                    </option>
                  ))}
                </select>
              </Field>
              <button disabled={!selected} onClick={generate}>
                {busy ? "Working…" : "Generate review draft"}
              </button>
            </fieldset>
            <p className="muted">
              Drafts are suggestions. Use the approval button to save final
              feedback.
            </p>
          </div>
          {reviews.map((r) => (
            <ReviewCard
              key={r._id}
              review={r}
              onApprove={approve}
              busy={busy}
            />
          ))}
          {!reviews.length && (
            <p className="empty">No review drafts for this submission yet.</p>
          )}
        </section>
      </div>
    </>
  );
}
