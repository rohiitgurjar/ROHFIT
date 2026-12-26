import { useState } from "react";
import type { FormEvent } from "react";
import { apiRequest } from "../services/api";
import type { HealthKind, HealthRecord } from "../types/health";
import { dayToTimestamp, workoutDay } from "../types/workout";

type Props = {
  day: string; kind: HealthKind; records: HealthRecord[]; token: string;
  onChange: (message: string) => void;
};

export default function HealthRecordCard({ day, kind, records, token, onChange }: Props) {
  const [value, setValue] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const water = kind === "water";
  const title = water ? "Water log" : "Weight log";
  const unit = water ? "ml" : "kg";
  const metric = (r: HealthRecord) => water ? r.amountMl ?? 0 : r.weight ?? 0;
  const total = records.reduce((sum, r) => sum + metric(r), 0);

  function reset() { setValue(""); setEditing(null); setError(""); }
  function edit(record: HealthRecord) {
    setEditing(record.id); setValue(String(metric(record))); setError("");
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      // Today's entries keep the actual logging time. Past dates use the India day boundary.
      const recordedAt = editing === null && day !== workoutDay() ? dayToTimestamp(day) : undefined;
      await apiRequest("/" + kind + (editing === null ? "" : "/" + editing), {
        method: editing === null ? "POST" : "PUT",
        body: JSON.stringify({ [water ? "amountMl" : "weight"]: Number(value), recordedAt })
      }, token);
      onChange(editing === null ? title + " added." : title + " updated.");
      reset();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to save record."); }
    finally { setBusy(false); }
  }

  async function remove(record: HealthRecord) {
    if (busy || !window.confirm("Delete this " + kind + " entry?")) return;
    setBusy(true); setError("");
    try {
      await apiRequest("/" + kind + "/" + record.id, { method: "DELETE" }, token);
      if (editing === record.id) reset();
      onChange(title + " deleted.");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to delete record."); }
    finally { setBusy(false); }
  }

  return <section className="summary-card health-record-card">
    <h2>{title}</h2>
    <div className="health-metric">
      <strong>{water ? total : records.length ? metric(records[0]) : "—"} {unit}</strong>
      <span>{water ? "Total logged for this date" : "Latest reading for this date"}</span>
    </div>
    <form className="health-form" onSubmit={save}>
      <label>{water ? "Water amount (ml)" : "Body weight (kg)"}
        <input type="number" required min={water ? 1 : 0.01} max={water ? 10000 : 999.99}
          step={water ? 1 : 0.01} value={value} disabled={busy} onChange={e => setValue(e.target.value)} />
      </label>
      <div className="health-actions">
        <button className="add-workout-button" disabled={busy} type="submit">{busy ? "Saving…" : editing === null ? water ? "Log water" : "Log weight" : water ? "Save water changes" : "Save weight changes"}</button>
        {editing !== null && <button className="secondary-button" type="button" onClick={reset} disabled={busy}>Cancel</button>}
      </div>
    </form>
    {error && <p role="alert" className="auth-error">{error}</p>}
    <h3>Entries <span className="muted-copy">({records.length})</span></h3>
    {records.length === 0 && <p className="empty-message">Nothing logged on this date.</p>}
    <div className="health-record-list">{records.map(record => <div className="health-record-row" key={record.id}>
      <strong>{metric(record)} {unit}</strong>
      <div className="health-actions">
        <button className="secondary-button" disabled={busy} aria-label={`Edit ${kind} ${metric(record)} ${unit}`} onClick={() => edit(record)}>Edit</button>
        <button className="delete-button" disabled={busy} aria-label={`Delete ${kind} ${metric(record)} ${unit}`} onClick={() => remove(record)}>Delete</button>
      </div>
    </div>)}</div>
  </section>;
}
