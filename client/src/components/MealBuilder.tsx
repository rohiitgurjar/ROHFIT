import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/useAuth";
import { dayToTimestamp, workoutDay } from "../types/workout";
import { addNutrients, capitalize, emptyNutrients, mealTypes, nutritionFor } from "../types/nutrition";
import type { Food, FoodResponse, Meal } from "../types/nutrition";
import NutritionValues from "./NutritionValues";

type DraftEntry = { key: number; food: Food; grams: string };
type Props = { initialDay: string; meal?: Meal; onSaved: (day: string, wasEdit: boolean) => void; onCancel: () => void };

function FoodSource({ food }: { food: Food }) {
  if (food.source === "reference" && food.sourceRef) {
    return <a className="food-source" href={`https://fdc.nal.usda.gov/food-details/${food.sourceRef}/nutrients`} target="_blank" rel="noreferrer">USDA reference ↗</a>;
  }
  return <span className="food-source">{food.source === "personal" ? "Personal food" : "Shared catalogue"}</span>;
}

function CustomFood({ onAdded, onCancel }: { onAdded: (food: Food) => void; onCancel: () => void }) {
  const { token } = useAuth();
  const [name, setName] = useState("");
  const [values, setValues] = useState({ caloriesPer100g: "", proteinPer100g: "", carbsPer100g: "", fatsPer100g: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || busy) return;
    try {
      setBusy(true);
      setError("");
      const response = await apiRequest<{ data: Food }>("/foods", {
        method: "POST", body: JSON.stringify({
          name: name.trim(), caloriesPer100g: Number(values.caloriesPer100g),
          proteinPer100g: Number(values.proteinPer100g), carbsPer100g: Number(values.carbsPer100g),
          fatsPer100g: Number(values.fatsPer100g),
        }),
      }, token);
      onAdded(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save food.");
    } finally { setBusy(false); }
  }
  return <form className="personal-food-form" onSubmit={submit} id="personal-food-form">
    <div className="section-heading"><h3>Create personal food</h3><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>Cancel</button></div>
    <p className="muted-copy">Enter the values per 100 g from your food label or recipe. Only you can use this saved food.</p>
    {error && <p className="auth-error" role="alert">{error}</p>}
    <label>Food name<input required maxLength={150} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Mess paneer recipe" /></label>
    <div className="nutrition-form-grid">
      {([
        ["caloriesPer100g", "Calories (kcal)", 900],
        ["proteinPer100g", "Protein (g)", 100],
        ["carbsPer100g", "Carbs (g)", 100],
        ["fatsPer100g", "Fat (g)", 100],
      ] as const).map(([field, label, max]) => (
        <label key={field}>{label}<input type="number" required min="0" max={max} step="0.01" value={values[field]}
          onChange={e => setValues(old => ({ ...old, [field]: e.target.value }))} /></label>
      ))}
    </div>
    <button type="submit" className="add-workout-button" disabled={busy}>{busy ? "Saving…" : "Save & add to meal"}</button>
  </form>;
}

export default function MealBuilder({ initialDay, meal, onSaved, onCancel }: Props) {
  const { token } = useAuth();
  const originalDay = meal ? workoutDay(new Date(meal.consumedAt)) : initialDay;
  const [name, setName] = useState(meal?.name ?? "");
  const [type, setType] = useState(meal?.mealType || "breakfast");
  const [date, setDate] = useState(originalDay);
  const [entries, setEntries] = useState<DraftEntry[]>(() => meal?.entries.map(entry => ({
    key: entry.id, food: entry.food, grams: String(entry.quantityGrams),
  })) ?? []);
  const [search, setSearch] = useState("");
  const [foodRevision, setFoodRevision] = useState(0);
  const [result, setResult] = useState<{ key: string; foods?: Food[]; error?: string } | null>(null);
  const [showCustom, setShowCustom] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const nextKey = useRef(-1);
  const key = search.trim() + "#" + foodRevision;
  const loaded = result?.key === key ? result : null;
  const total = entries.reduce((sum, entry) => addNutrients(sum, nutritionFor(entry.food, Number(entry.grams))), emptyNutrients());

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      apiRequest<FoodResponse>("/foods?search=" + encodeURIComponent(search.trim()), { signal: controller.signal }, token)
        .then(response => {
          if (!controller.signal.aborted) setResult({ key, foods: response.data });
        })
        .catch(err => {
          if (!controller.signal.aborted) setResult({ key, error: err instanceof Error ? err.message : "Unable to search foods" });
        });
    }, 200);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [key, search, token]);

  useEffect(() => {
    if (showCustom) document.getElementById("personal-food-form")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [showCustom]);

  function addFood(food: Food) {
    const newKey = nextKey.current--;
    setEntries(old => old.some(entry => entry.food.id === food.id) ? old : [...old, { key: newKey, food, grams: "100" }]);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || saving) return;
    if (!entries.length) { setError("Add at least one food to your meal."); return; }
    if (entries.some(entry => !Number.isFinite(Number(entry.grams)) || Number(entry.grams) < 0.01 || Number(entry.grams) > 999999.99)) {
      setError("Enter a positive quantity in grams for every food.");
      return;
    }
    if (showCustom) { setError("Save or cancel the personal food form first."); return; }
    try {
      setSaving(true);
      setError("");
      await apiRequest(meal ? "/meals/" + meal.id : "/meals", {
        method: meal ? "PUT" : "POST",
        body: JSON.stringify({
          name: name.trim() || capitalize(type), mealType: type,
          ...(!meal || date !== originalDay ? { consumedAt: date === workoutDay() ? new Date().toISOString() : dayToTimestamp(date) } : {}),
          entries: entries.map(entry => ({ foodId: entry.food.id, quantityGrams: Number(entry.grams) })),
        }),
      }, token);
      setName("");
      setEntries([]);
      setSearch("");
      onSaved(date, Boolean(meal));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save meal.");
    } finally { setSaving(false); }
  }

  return <section className="meal-builder summary-card" id="log-meal">
    <div className="section-heading">
      <h2>{meal ? "Edit meal" : "Log a meal"}</h2>
      {meal && <button type="button" disabled={saving} className="secondary-button" onClick={onCancel}>Cancel edit</button>}
    </div>
    <form className="meal-form" onSubmit={save}>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <div className="nutrition-form-grid">
        <label>Meal type<select value={type} onChange={e => setType(e.target.value)}>
          {!mealTypes.some(item => item === type) && <option value={type}>{capitalize(type)}</option>}
          {mealTypes.map(item => <option key={item} value={item}>{capitalize(item)}</option>)}
        </select></label>
        <label>Meal date<input type="date" required value={date} onChange={e => setDate(e.target.value)} /></label>
        <label>Meal name (optional)<input maxLength={100} value={name} onChange={e => setName(e.target.value)} placeholder={capitalize(type)} /></label>
      </div>

      <div className="food-picker">
        <div className="section-heading"><h3>Food catalogue</h3><button type="button" className="secondary-button" onClick={() => setShowCustom(v => !v)} disabled={saving}>+ Personal food</button></div>
        <label>Search foods<input type="search" value={search} maxLength={150} onChange={e => setSearch(e.target.value)} placeholder="Rice, dal, oats…" /></label>
        <p className="muted-copy">Reference values are estimates per 100 g. Match the preparation and weigh the portion you ate.</p>
        {!loaded ? <p role="status">Searching foods…</p> : loaded.error ? (
          <div><p role="alert">{loaded.error}</p><button type="button" className="secondary-button" onClick={() => setFoodRevision(n => n + 1)}>Retry</button></div>
        ) : loaded.foods?.length ? (
          <div className="food-results">
            {loaded.foods.map(food => {
              const added = entries.some(entry => entry.food.id === food.id);
              return <div className="food-result" key={food.id}>
                <div><strong>{food.name}</strong><NutritionValues values={nutritionFor(food, 100)} compact /><FoodSource food={food} /></div>
                <button type="button" className="secondary-button" aria-label={`Add ${food.name}`} disabled={added || saving || entries.length >= 100} onClick={() => addFood(food)}>{added ? "Added" : "+ Add"}</button>
              </div>;
            })}
          </div>
        ) : <p className="empty-message">No matching foods. Search another name or create a personal food.</p>}
      </div>

      <div className="meal-draft">
        <h3>Meal items</h3>
        {!entries.length ? <p className="empty-message">Choose food to start logging.</p> : entries.map(entry => (
          <div className="meal-draft-item" key={entry.key}>
            <div><strong>{entry.food.name}</strong><NutritionValues values={nutritionFor(entry.food, Number(entry.grams))} compact /></div>
            <label className="quantity-label">Grams<input aria-label={`Grams of ${entry.food.name}`} type="number" required min="0.01" max="999999.99" step="0.01" value={entry.grams}
              onChange={e => setEntries(old => old.map(item => item.key === entry.key ? { ...item, grams: e.target.value } : item))} /></label>
            <button type="button" className="delete-button" aria-label={`Remove ${entry.food.name}`} disabled={saving} onClick={() => setEntries(old => old.filter(item => item.key !== entry.key))}>Remove</button>
          </div>
        ))}
      </div>
      <NutritionValues values={total} />
      <button type="submit" className="add-workout-button" disabled={saving || !entries.length}>{saving ? "Saving…" : meal ? "Save meal changes" : "Save meal"}</button>
    </form>
    {showCustom && <CustomFood onCancel={() => setShowCustom(false)} onAdded={food => {
      addFood(food); setShowCustom(false); setFoodRevision(n => n + 1); setError("");
    }} />}
  </section>;
}
