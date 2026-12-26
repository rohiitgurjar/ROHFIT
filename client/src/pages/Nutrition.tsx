import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { apiRequest } from "../services/api";
import { workoutDay } from "../types/workout";
import type { Meal, MealsResponse } from "../types/nutrition";
import { capitalize } from "../types/nutrition";
import MealBuilder from "../components/MealBuilder";
import NutritionValues from "../components/NutritionValues";

export default function Nutrition() {
  const { token } = useAuth();
  const { hash } = useLocation();
  const [day, setDay] = useState(workoutDay);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: MealsResponse; error?: string } | null>(null);
  const [editing, setEditing] = useState<Meal | undefined>();
  const [builderVersion, setBuilderVersion] = useState(0);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const key = day + "#" + revision;
  const loaded = result?.key === key ? result : null;
  const data = loaded?.data;

  useEffect(() => { if (hash === "#log-meal") document.getElementById("log-meal")?.scrollIntoView({ behavior: "smooth" }); }, [hash]);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    apiRequest<MealsResponse>("/meals?date=" + encodeURIComponent(day), { signal: controller.signal }, token)
      .then(response => { if (!controller.signal.aborted) setResult({ key, data: response }); })
      .catch(err => { if (!controller.signal.aborted) setResult({ key, error: err instanceof Error ? err.message : "Unable to load meals" }); });
    return () => controller.abort();
  }, [day, key, token]);

  function refresh() { setRevision(n => n + 1); }
  function scrollToBuilder() { document.getElementById("log-meal")?.scrollIntoView({ behavior: "smooth", block: "start" }); }
  function editMeal(meal: Meal) {
    setEditing(meal);
    setBuilderVersion(v => v + 1);
    setError("");
    setNotice("");
    scrollToBuilder();
  }
  async function removeMeal(meal: Meal) {
    if (!token || deleting !== null || !window.confirm(`Delete ${meal.name} and its food entries?`)) return;
    setDeleting(meal.id); setError(""); setNotice("");
    try {
      await apiRequest("/meals/" + meal.id, { method: "DELETE" }, token);
      if (editing?.id === meal.id) setEditing(undefined);
      refresh();
      setNotice("Meal deleted.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete meal.");
    } finally { setDeleting(null); }
  }

  return <main className="dashboard nutrition-page">
    <header className="dashboard-header">
      <div><h1>Nutrition</h1><p className="subtitle">Log your meals and review nutrient totals.</p></div>
      <button type="button" className="add-workout-button dashboard-log-link" onClick={scrollToBuilder}>+ Log meal</button>
    </header>
    {notice && <p role="status" className="workout-notice">{notice}</p>}
    {error && <p role="alert" className="auth-error">{error}</p>}

    <section className="summary-card daily-nutrition">
      <div className="section-heading">
        <h2>Daily intake</h2>
        <div className="nutrition-date-control">
          <label>View date<input type="date" value={day} onChange={e => e.target.value && setDay(e.target.value)} /></label>
          <button type="button" className="secondary-button" onClick={() => setDay(workoutDay())}>Today</button>
        </div>
      </div>
      {!loaded ? <p role="status">Loading daily nutrition…</p> : loaded.error ? (
        <div><p role="alert">{loaded.error}</p><button className="secondary-button" onClick={refresh}>Retry</button></div>
      ) : data && <NutritionValues values={data.totals} />}
    </section>

    <section className="meal-history recent-section">
      <div className="section-heading"><h2>Meal history</h2>{data && <span className="workout-count">{data.data.length} meals</span>}</div>
      {data?.data.length === 0 && <p className="empty-message">No meals logged for this date.</p>}
      {data?.data.map(meal => <article key={meal.id} className="summary-card meal-history-card">
        <div className="section-heading">
          <div><h3>{meal.name}</h3><p className="muted-copy">{capitalize(meal.mealType || "meal")}</p></div>
          <div className="meal-actions">
            <button className="secondary-button" disabled={deleting !== null} onClick={() => editMeal(meal)}>Edit</button>
            <button className="delete-button" disabled={deleting !== null} onClick={() => removeMeal(meal)}>{deleting === meal.id ? "Deleting…" : "Delete"}</button>
          </div>
        </div>
        <div className="meal-history-items">{meal.entries.map(entry => <div className="meal-history-item" key={entry.id}>
          <div><strong>{entry.food.name}</strong> <small>{entry.quantityGrams} g</small></div>
          <NutritionValues values={entry.nutrition} compact />
        </div>)}</div>
        <div className="meal-total"><NutritionValues values={meal.totals} compact /></div>
      </article>)}
    </section>

    <MealBuilder key={(editing?.id ?? "new") + "-" + builderVersion} initialDay={day} meal={editing}
      onCancel={() => { setEditing(undefined); setBuilderVersion(v => v + 1); }}
      onSaved={(savedDay, wasEdit) => {
        setDay(savedDay); setEditing(undefined); setBuilderVersion(v => v + 1); refresh();
        setNotice(wasEdit ? "Meal updated." : "Meal saved."); setError("");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }} />
  </main>;
}
