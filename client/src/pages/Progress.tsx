import { useEffect, useState } from "react";
import { useAuth } from "../context/useAuth";
import { apiRequest } from "../services/api";
import { workoutDay } from "../types/workout";
import type { AnalyticsResponse } from "../types/analytics";
import type { Goal, HealthRecord } from "../types/health";
import HealthRecordCard from "../components/HealthRecordCard";
import FitnessGoals from "../components/FitnessGoals";
import HealthTrends from "../components/HealthTrends";

type EntryResponse<T> = { data: T };
type DateResult = { day: string; data?: { water: HealthRecord[]; weight: HealthRecord[] }; error?: string };
type OverviewResult = { key: string; data?: { analytics: AnalyticsResponse["data"]; goals: Goal[] }; error?: string };

export default function Progress() {
  const { token } = useAuth();
  const [day, setDay] = useState(workoutDay);
  const [days, setDays] = useState(30);
  const [revision, setRevision] = useState(0);
  const [dateResult, setDateResult] = useState<DateResult | null>(null);
  const [overview, setOverview] = useState<OverviewResult | null>(null);
  const [notice, setNotice] = useState("");
  const overviewKey = String(days);
  const loadedDate = dateResult?.day === day ? dateResult : null;
  const loadedOverview = overview?.key === overviewKey ? overview : null;

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    const query = "?date=" + encodeURIComponent(day);
    Promise.all([
      apiRequest<EntryResponse<HealthRecord[]>>("/water" + query, options, token),
      apiRequest<EntryResponse<HealthRecord[]>>("/weight" + query, options, token)
    ]).then(([water, weight]) => {
      if (!controller.signal.aborted) setDateResult({ day, data: { water: water.data, weight: weight.data } });
    }).catch(err => {
      if (!controller.signal.aborted) setDateResult({ day, error: err instanceof Error ? err.message : "Unable to load logs." });
    });
    return () => controller.abort();
  }, [token, day, revision]);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([
      apiRequest<AnalyticsResponse>("/analytics?days=" + days, options, token),
      apiRequest<EntryResponse<Goal[]>>("/goals", options, token)
    ]).then(([analytics, goals]) => {
      if (!controller.signal.aborted) setOverview({ key: overviewKey, data: { analytics: analytics.data, goals: goals.data } });
    }).catch(err => {
      if (!controller.signal.aborted) setOverview({ key: overviewKey, error: err instanceof Error ? err.message : "Unable to load progress." });
    });
    return () => controller.abort();
  }, [token, days, overviewKey, revision]);

  function updated(message: string) { setNotice(message); setRevision(n => n + 1); }
  function retry() { setRevision(n => n + 1); }

  if (!token) return null;

  return <main className="dashboard progress-page">
    <header className="dashboard-header">
      <div><h1>Progress</h1><p className="subtitle">Log water and weight, and track fitness goals.</p></div>
    </header>
    {notice && <p role="status" className="workout-notice">{notice}</p>}
    <section className="health-daily">
      <div className="section-heading">
        <h2>Daily logs</h2>
        <div className="health-date-control"><label>Record date<input type="date" max={workoutDay()} value={day} onChange={e => e.target.value && setDay(e.target.value)}/></label>
          <button className="secondary-button" onClick={() => setDay(workoutDay())}>Today</button>
        </div>
      </div>
      {!loadedDate ? <p role="status">Loading daily logs…</p> : loadedDate.error ?
        <div><p role="alert">{loadedDate.error}</p><button className="secondary-button" onClick={retry}>Retry</button></div> :
        loadedDate.data && <div className="health-grid">
          <HealthRecordCard key={"water-" + day} kind="water" day={day} records={loadedDate.data.water} token={token} onChange={updated}/>
          <HealthRecordCard key={"weight-" + day} kind="weight" day={day} records={loadedDate.data.weight} token={token} onChange={updated}/>
        </div>}
    </section>
    <section className="analytics-section">
      <div className="section-heading"><div><h2>Health trends</h2><p className="muted-copy">Charts show logged entries; unlogged days are not measurements.</p></div>
        <label>Trend range<select value={days} onChange={e => setDays(Number(e.target.value))}>
          <option value={7}>7 days</option><option value={30}>30 days</option><option value={90}>90 days</option>
        </select></label>
      </div>
      {!loadedOverview ? <p role="status">Loading progress…</p> : loadedOverview.error ?
        <div><p role="alert">{loadedOverview.error}</p><button className="secondary-button" onClick={retry}>Retry</button></div> :
        loadedOverview.data && <HealthTrends data={loadedOverview.data.analytics}/>}
    </section>
    {loadedOverview?.data && <FitnessGoals goals={loadedOverview.data.goals} token={token} onChange={updated}/>}
  </main>;
}
