import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import WorkoutBuilder from "../components/WorkoutBuilder";
import WorkoutCard from "../components/WorkoutCard";
import WorkoutDetails from "../components/WorkoutDetails";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/useAuth";
import { toWorkout, workoutTypes } from "../types/workout";
import type { NewWorkout, WorkoutPageResponse } from "../types/workout";

const defaults = { search: "", type: "", minDuration: "", from: "", to: "", sort: "date:desc" };
type Filters = typeof defaults;
const LIMIT = 10;

function Workouts() {
  const { token } = useAuth();
  const [params, setParams] = useSearchParams();
  const { hash } = useLocation();
  const detailSection = useRef<HTMLElement>(null);
  const selected = Number(params.get("workout"));
  const selectedId = Number.isSafeInteger(selected) && selected > 0 ? selected : null;

  const [draft, setDraft] = useState<Filters>(defaults);
  const [filters, setFilters] = useState<Filters>(defaults);
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: WorkoutPageResponse; error?: string } | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const [sortBy, order] = filters.sort.split(":");
  const query = new URLSearchParams({ page: String(page), limit: String(LIMIT), sortBy, order });
  for (const field of ["search", "type", "minDuration", "from", "to"] as const) {
    if (filters[field].trim()) query.set(field, filters[field].trim());
  }
  const endpoint = "/workouts?" + query.toString();
  const requestKey = endpoint + "#" + revision;
  const loaded = result?.key === requestKey ? result : null;
  const data = loaded?.data;

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();

    apiRequest<WorkoutPageResponse>(endpoint, { signal: controller.signal }, token)
      .then(response => {
        if (controller.signal.aborted) return;
        const lastPage = Math.max(1, response.pagination.totalPages);
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setResult({ key: requestKey, data: response });
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, error: error instanceof Error ? error.message : "Unable to load workouts" });
        }
      });
    return () => controller.abort();
  }, [endpoint, requestKey, page, token]);

  useEffect(() => {
    if (selectedId) detailSection.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    else if (hash === "#log-workout") document.getElementById("log-workout")?.scrollIntoView({ behavior: "smooth" });
  }, [selectedId, hash]);

  function refresh() { setRevision(value => value + 1); }
  function showDetails(id: number | null) {
    setParams(id === null ? {} : { workout: String(id) });
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft.from && draft.to && draft.from > draft.to) {
      setActionError("The start date must be before or equal to the end date.");
      return;
    }
    setActionError("");
    setNotice("");
    setPage(1);
    setFilters({ ...draft });
  }

  function clearFilters() {
    setDraft(defaults);
    setFilters(defaults);
    setPage(1);
    setActionError("");
  }

  async function deleteWorkout(id: number) {
    if (!token || busy !== null) return;
    setBusy(id);
    setActionError("");
    setNotice("");
    try {
      await apiRequest(`/workouts/${id}`, { method: "DELETE" }, token);
      if (selectedId === id) showDetails(null);
      refresh();
      setNotice("Workout deleted.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Unable to delete workout.");
    } finally {
      setBusy(null);
    }
  }

  async function updateWorkout(id: number, payload: NewWorkout) {
    if (!token || busy !== null) throw new Error("Please wait and retry.");
    setBusy(id);
    setActionError("");
    setNotice("");
    try {
      await apiRequest(`/workouts/${id}`, { method: "PUT", body: JSON.stringify(payload) }, token);
      refresh();
      setNotice("Workout updated.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Unable to update workout.");
      throw err;
    } finally {
      setBusy(null);
    }
  }

  function handleCreated(id: number) {
    clearFilters();
    setNotice("Workout saved.");
    refresh();
    showDetails(id);
  }

  return (
    <main className="dashboard workout-page">
      <header className="dashboard-header">
        <div><h1>Workouts</h1><p className="subtitle">Log sessions and review your training history.</p></div>
        <button type="button" className="add-workout-button dashboard-log-link"
          onClick={() => document.getElementById("log-workout")?.scrollIntoView({ behavior: "smooth" })}>
          + Log workout
        </button>
      </header>

      {actionError && <p className="auth-error" role="alert">{actionError}</p>}
      {notice && <p className="workout-notice" role="status">{notice}</p>}

      {selectedId !== null && (
        <section ref={detailSection} className="workout-detail-section">
          <WorkoutDetails key={`${selectedId}-${revision}`} workoutId={selectedId} onClose={() => showDetails(null)} />
        </section>
      )}

      <section className="recent-section">
        <div className="section-heading">
          <h2>Workout history</h2>
          {data && <span className="workout-count">{data.pagination.total} sessions</span>}
        </div>

        <form className="history-filters" onSubmit={applyFilters}>
          <label>Search<input value={draft.search} maxLength={100} placeholder="Workout name"
            onChange={e => setDraft(old => ({ ...old, search: e.target.value }))} /></label>
          <label>Type<select value={draft.type} onChange={e => setDraft(old => ({ ...old, type: e.target.value }))}>
            <option value="">All types</option>
            {workoutTypes.map(type => <option key={type} value={type}>{type}</option>)}
          </select></label>
          <label>Min. minutes<input type="number" min="0" max="2147483647" step="1" value={draft.minDuration}
            onChange={e => setDraft(old => ({ ...old, minDuration: e.target.value }))} /></label>
          <label>From<input type="date" value={draft.from} onChange={e => setDraft(old => ({ ...old, from: e.target.value }))} /></label>
          <label>To<input type="date" value={draft.to} onChange={e => setDraft(old => ({ ...old, to: e.target.value }))} /></label>
          <label>Sort by<select value={draft.sort} onChange={e => setDraft(old => ({ ...old, sort: e.target.value }))}>
            <option value="date:desc">Newest first</option>
            <option value="date:asc">Oldest first</option>
            <option value="duration:desc">Longest first</option>
            <option value="duration:asc">Shortest first</option>
          </select></label>
          <div className="filter-actions">
            <button type="submit" className="add-workout-button">Apply filters</button>
            <button type="button" className="secondary-button" onClick={clearFilters}>Clear</button>
          </div>
        </form>

        {!loaded ? <p className="empty-message" role="status">Loading workout history…</p> :
          loaded.error ? <div className="empty-message"><p role="alert">{loaded.error}</p><button className="secondary-button" onClick={refresh}>Retry</button></div> :
          data && data.data.length === 0 ? <p className="empty-message">No matching workouts. Try changing your filters.</p> :
          data && <div className="workout-list">
            {data.data.map(toWorkout).map(workout => (
              <WorkoutCard key={workout.id} workout={workout}
                isDeleting={busy === workout.id} isUpdating={busy !== null}
                onDelete={deleteWorkout} onUpdate={updateWorkout} onClick={() => showDetails(workout.id)} />
            ))}
          </div>}

        {data && data.pagination.totalPages > 1 && (
          <div className="history-pagination">
            <button className="secondary-button" disabled={page <= 1 || busy !== null} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page} of {data.pagination.totalPages}</span>
            <button className="secondary-button" disabled={page >= data.pagination.totalPages || busy !== null} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </section>

      <section className="add-workout-section" id="log-workout">
        <WorkoutBuilder onCreated={handleCreated} />
      </section>
    </main>
  );
}
export default Workouts;
