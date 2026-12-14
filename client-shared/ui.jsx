import { useState, useId, cloneElement } from "react";
export function useTask() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(operation) {
    setBusy(true);
    setError("");
    try {
      return await operation();
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run, setError };
}
export const ErrorNotice = ({ error }) =>
  error ? (
    <p role="alert" className="error">
      {error}
    </p>
  ) : null;
export const Output = ({ children }) => (
  <pre className="output">{children}</pre>
);
export function Field({ label, children }) {
  const generatedId = useId();
  const id = children.props.id || generatedId;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, { id })}
    </div>
  );
}
export const splitTopics = (value) =>
  value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
