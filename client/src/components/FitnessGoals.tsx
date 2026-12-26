import { useState } from "react";
import type { FormEvent } from "react";
import { goalDefinitions, isGoalType } from "../types/health";
import type { Goal, GoalType } from "../types/health";
import { workoutDay } from "../types/workout";
import { apiRequest } from "../services/api";

export default function FitnessGoals({ goals, token, onChange }: { goals: Goal[]; token: string; onChange: (message: string) => void }) {
  const [editing, setEditing] = useState<number | null>(null);
  const [goalType, setGoalType] = useState<GoalType>("workouts");
  const [target, setTarget] = useState("");
  const [start, setStart] = useState(workoutDay);
  const [end, setEnd] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function reset() { setEditing(null); setGoalType("workouts"); setTarget(""); setStart(workoutDay()); setEnd(""); setError(""); }
  function edit(goal: Goal) {
    if (!isGoalType(goal.goalType)) return;
    setEditing(goal.id); setGoalType(goal.goalType); setTarget(String(goal.targetValue));
    setStart(goal.startDate); setEnd(goal.endDate ?? ""); setError("");
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      await apiRequest("/goals" + (editing === null ? "" : "/" + editing), {
        method: editing === null ? "POST" : "PUT",
        body: JSON.stringify({ goalType, targetValue: Number(target), startDate: start, endDate: end || null })
      }, token);
      onChange(editing === null ? "Goal created." : "Goal updated."); reset();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to save goal."); }
    finally { setBusy(false); }
  }

  async function remove(goal: Goal) {
    if (busy || !window.confirm("Delete this goal? Your workout and health logs will be preserved.")) return;
    setBusy(true); setError("");
    try {
      await apiRequest("/goals/" + goal.id, { method: "DELETE" }, token);
      if (editing === goal.id) reset();
      onChange("Goal deleted.");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to delete goal."); }
    finally { setBusy(false); }
  }

  return <section className="summary-card fitness-goals">
    <h2>Fitness goals</h2>
    <div className="goal-list">
      {goals.length === 0 && <p className="empty-message">No goals set yet.</p>}
      {goals.map(goal => {
        const definition = isGoalType(goal.goalType) ? goalDefinitions[goal.goalType] : null;
        const ratio = goal.progress !== null && goal.targetValue > 0 ? Math.min(1, goal.progress / goal.targetValue) : 0;
        const status = goal.status ?? "untracked";
        return <article key={goal.id} className="goal-card">
          <div className="section-heading">
            <h3>{definition?.label ?? goal.goalType}</h3>
            <span className={"goal-status goal-" + status}>{status}</span>
          </div>
          <p className="muted-copy">{goal.startDate} — {goal.endDate ?? "No end date"}</p>
          {goal.progress === null
            ? <p>Target: {goal.targetValue} · Historical goal (automatic progress unavailable)</p>
            : <><strong className="goal-progress-value">{goal.progress} / {goal.targetValue} {definition?.unit}</strong>
              <progress aria-label={"Progress for " + (definition?.label ?? goal.goalType)} value={ratio} max={1} />
              <p className="muted-copy">{Math.round(ratio * 100)}% of target</p></>}
          <div className="health-actions">
            {definition && <button className="secondary-button" onClick={() => edit(goal)} disabled={busy}>Edit goal</button>}
            <button className="delete-button" onClick={() => remove(goal)} disabled={busy}>Delete goal</button>
          </div>
        </article>;
      })}
    </div>
    <form className="goal-form" onSubmit={save}>
      <h3>{editing === null ? "Create a goal" : "Edit goal"}</h3>
      <div className="goal-fields">
        <label>Goal type<select value={goalType} disabled={busy} onChange={e => setGoalType(e.target.value as GoalType)}>
          {Object.entries(goalDefinitions).map(([type, def]) => <option key={type} value={type}>{def.label}</option>)}
        </select></label>
        <label>Target ({goalDefinitions[goalType].unit})
          <input type="number" required min={1} max={1000000} step={1} value={target} disabled={busy} onChange={e => setTarget(e.target.value)}/>
        </label>
        <label>Start date<input type="date" required value={start} disabled={busy} onChange={e => setStart(e.target.value)}/></label>
        <label>End date (optional)<input type="date" min={start} value={end} disabled={busy} onChange={e => setEnd(e.target.value)}/></label>
      </div>
      <p className="muted-copy">Progress counts your recorded activity within the goal dates. Targets are set by you.</p>
      {error && <p role="alert" className="auth-error">{error}</p>}
      <div className="health-actions">
        <button type="submit" className="add-workout-button" disabled={busy}>{busy ? "Saving…" : editing === null ? "Create goal" : "Save goal changes"}</button>
        {editing !== null && <button className="secondary-button" type="button" disabled={busy} onClick={reset}>Cancel</button>}
      </div>
    </form>
  </section>;
}
