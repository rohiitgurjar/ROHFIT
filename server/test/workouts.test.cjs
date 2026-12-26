const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const { once } = require("node:events");
require("dotenv/config");

// Run only on a local development database. Every connection uses a new private schema.
if (process.env.NODE_ENV === "production" || process.env.DATABASE_URL ||
    !["localhost", "127.0.0.1", "::1"].includes(process.env.DB_HOST) ||
    !process.env.DB_NAME || !process.env.DB_USER) {
    throw new Error("Use local DB_HOST, DB_USER, DB_NAME settings for tests. Unset DATABASE_URL.");
}
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = randomBytes(32).toString("hex");
const schema = "rf_test_" + randomBytes(12).toString("hex");
const pool = require("../dist/db").default;
pool.options.options += " -c search_path=" + schema;
const setup = require("../scripts/setup.cjs");
const app = require("../dist/index").default;
let server, owner, other, squat, bench, created = false;

async function api(path, { body, method = body ? "POST" : "GET", token = owner, status = 200 } = {}) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/${path}`, {
        method, headers: { "Content-Type": "application/json",
            ...(token ? { Authorization: "Bearer " + token } : {}) },
        body: JSON.stringify(body)
    });
    const result = await response.json();
    assert.equal(response.status, status, method + " " + path + " " + (result.message || ""));
    return result.data;
}
async function account(email) {
    const body = { name: "Demo User", email, password: randomBytes(16).toString("hex") };
    await api("auth/register", { body, status: 201 });
    return (await api("auth/login", { body })).token;
}
before(async () => {
    await pool.query("CREATE SCHEMA " + schema);
    created = true;
    assert.equal((await pool.query("SELECT current_schema() AS name")).rows[0].name, schema);
    await setup();
    assert.equal((await pool.query("SELECT * FROM foods")).rowCount, 9);
    await setup({ demo: true });
    await setup({ demo: true });
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    owner = await account("one@example.org");
    other = await account("two@example.org");
    const catalogue = await api("exercises");
    assert.equal(catalogue.length, 12);
    squat = catalogue.find(e => e.name === "Squat").id;
    bench = catalogue.find(e => e.name === "Bench Press").id;
});
after(async () => {
    if (server) await new Promise(resolve => server.close(resolve));
    try {
        if (created) await pool.query("DROP SCHEMA " + schema + " CASCADE");
    } finally { await pool.end(); }
});

const base = { name: "Leg session", type: "Strength", duration: 45 };
function exercise(exerciseId, orderIndex) {
    return { exerciseId, orderIndex, sets: [1, 2, 3].map(setOrder => ({ setOrder, weight: 25, reps: 10 })) };
}
function complete(exercises) {
    return api("workouts/complete", { body: { ...base, exercises }, status: 201 });
}

test("catalogue ID differs from workout link ID and removal targets the correct exercise", async () => {
    const w = await complete([exercise(bench, 1), exercise(squat, 2)]);
    const path = `workouts/${w.id}/details`;
    const [first, second] = (await api(path)).exercises;
    assert.equal(first.exerciseName, "Bench Press");
    assert.equal(first.exerciseId, bench);
    assert.notEqual(first.id, bench);
    assert.equal(second.exerciseName, "Squat");
    const endpoint = "workout-exercises/" + second.id;
    await api(endpoint, { method: "DELETE", token: other, status: 404 });
    await api(endpoint, { method: "DELETE" });
    const left = (await api(path)).exercises;
    assert.deepEqual(left, [first]);
    await api("workout-exercises/" + first.id, { method: "DELETE" });
    assert.deepEqual((await api(path)).exercises, []);
});

test("a gap in set order and two simultaneous appends do not collide", async () => {
    const w = await complete([exercise(squat, 1)]);
    const path = `workouts/${w.id}/details`;
    const [link] = (await api(path)).exercises;
    await api("workout-sets/" + link.sets[1].id, { method: "DELETE" });
    const endpoint = `workout-exercises/${link.id}/sets`;
    const body = { weight: 30, reps: 8 };
    await api(endpoint, { body, token: other, status: 404 });
    await Promise.all([1, 2].map(() => api(endpoint, { body, status: 201 })));
    assert.deepEqual((await api(path)).exercises[0].sets.map(s => s.setOrder), [1, 3, 4, 5]);
    await api(endpoint, { body: { ...body, setOrder: 3 }, status: 409 });
});

test("date defaults and legacy null dates agree across dashboard and chart", async () => {
    const count = (await api("dashboard")).today.workouts;
    const w = await complete([exercise(squat, 1)]);
    assert.ok(w.performed_at);
    assert.equal((await api("dashboard")).today.workouts, count + 1);
    await pool.query("UPDATE workouts SET performed_at = NULL WHERE id = $1", [w.id]);
    assert.equal((await api("dashboard")).today.workouts, count + 1);
    const days = (await api("analytics?days=1")).workouts;
    assert.match(days[0].date, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(days[0].workoutCount, count + 1);
    assert.equal((await api("dashboard", { token: other })).today.workouts, 0);
    await pool.query("UPDATE workouts SET performed_at = CURRENT_DATE - 1 WHERE id = $1", [w.id]);
    assert.equal((await api("analytics?days=1")).workouts[0].workoutCount, count);
});

test("editing a mixed-case type preserves workout and ownership", async () => {
    const workout = await api("workouts", { body: base, status: 201 });
    assert.equal(workout.type, "strength");
    const path = "workouts/" + workout.id;
    const body = { ...base, type: "Hypertrophy", duration: 50 };
    const saved = await api(path, { method: "PUT", body });
    assert.equal(saved.type, "hypertrophy");
    assert.equal(saved.duration, 50);
    await api(path, { method: "PUT", body, token: other, status: 404 });
    await api(path, { method: "DELETE", token: other, status: 404 });
    assert.deepEqual((await api(path + "/details")).exercises, []);
});

test("invalid exercise rolls back the entire workout", async () => {
    const before = await api("workouts");
    await api("workouts/complete", {
        body: { ...base, exercises: [exercise(squat, 1), exercise(99999, 2)] }, status: 400
    });
    assert.deepEqual(await api("workouts"), before);
});

test("unauthenticated writes and reads are rejected", async () => {
    await api("foods", { body: {}, token: "", status: 401 });
    await api("workouts", { token: "", status: 401 });
});

test("repeat setup keeps demo foods unique and nutrition scales with grams", async () => {
    const foods = await api("foods?search=Demo");
    assert.equal(foods.length, 4);
    const foodId = foods.find(f => f.name === "Demo rice").id;
    await api("meals", { body: { name: "Lunch", entries: [{ foodId, quantityGrams: 150 }] }, status: 201 });
    assert.equal((await api("dashboard")).today.calories, 195);
    assert.equal((await api("analytics?days=1")).nutrition[0].calories, 195);
});

test("workout history filters and paginates in SQL while isolating users", async () => {
    const prefix = "History pagination";
    const jobs = [
        { name: prefix + " A", type: "cardio", duration: 25, performedAt: "2026-08-09T18:30:00.000Z" },
        { name: prefix + " B", type: "strength", duration: 45, performedAt: "2026-08-10T06:00:00.000Z" },
        { name: prefix + " C", type: "strength", duration: 60, performedAt: "2026-08-11T06:00:00.000Z" },
        { name: prefix + " D", type: "strength", duration: 35, performedAt: "2026-08-11T06:00:00.000Z" },
    ];
    for (const body of jobs) await api("workouts", { body, status: 201 });
    await api("workouts", { token: other, body: { ...jobs[1], duration: 99 }, status: 201 });
    const path = "workouts?search=" + encodeURIComponent(prefix.toLowerCase()) + "&limit=2&sortBy=duration&order=desc";
    async function list(query) {
        const response = await fetch(`http://127.0.0.1:${server.address().port}/api/${query}`, {
            headers: { Authorization: "Bearer " + owner }
        });
        assert.equal(response.status, 200);
        return response.json();
    }
    const first = await list(path);
    assert.deepEqual(first.data.map(w => w.duration), [60, 45]);
    assert.deepEqual(first.pagination, { page: 1, limit: 2, total: 4, totalPages: 2 });
    const second = await list(path + "&page=2");
    assert.deepEqual(second.data.map(w => w.duration), [35, 25]);
    const beyond = await list(path + "&page=3");
    assert.deepEqual(beyond.data, []);
    assert.equal(beyond.pagination.total, 4);
    const filtered = await list(path + "&type=Strength&minDuration=40&from=2026-08-10&to=2026-08-10");
    assert.equal(filtered.pagination.total, 1);
    assert.equal(filtered.data[0].name, prefix + " B");
    assert.equal((await list("workouts?search=%25")).data.length, 0);
    assert.equal((await list("workouts?search=" + encodeURIComponent("' OR true --"))).pagination.total, 0);
    for (const q of ["limit=101", "page=0", "page=NaN", "order=garbage", "sortBy=DROP", "from=2026-08-12&to=2026-08-11", "limit=1&limit=2"]) {
        await api("workouts?" + q, { status: 400 });
    }
});

test("workout dates and notes are preserved, editable and clearable", async () => {
    const performedAt = "2026-08-09T18:30:00.000Z";
    const w = await api("workouts/complete", { body: {
        ...base, performedAt, notes: " First session ", exercises: [exercise(squat, 1)]
    }, status: 201 });
    assert.equal(w.performed_at, performedAt);
    assert.equal(w.notes, "First session");
    const path = "workouts/" + w.id;
    const unchanged = await api(path, { method: "PUT", body: { ...base, duration: 55 } });
    assert.equal(unchanged.performed_at, performedAt);
    assert.equal(unchanged.notes, "First session");
    const changed = await api(path, { method: "PUT", body: { ...base, performedAt: "2026-08-11T18:30:00.000Z", notes: "" } });
    assert.equal(changed.performed_at, "2026-08-11T18:30:00.000Z");
    assert.equal(changed.notes, null);
    assert.equal((await api(path + "/details")).notes, null);
    await api(path, { method: "PUT", body: { ...base, notes: "x".repeat(1001) }, status: 400 });
});

test("reference foods stay unique, personal foods stay private, and anonymous reads fail", async () => {
    const catalogue = await api("foods");
    assert.equal(catalogue.filter(f => f.source === "reference").length, 9);
    await api("foods", { token: "", status: 401 });
    const rice = (await api("foods?search=white%20rice"))[0];
    assert.equal(rice.sourceRef, 168878);
    assert.equal(rice.caloriesPer100g, 130);
    const foodInput = { name: "Personal recipe", caloriesPer100g: 200,
        proteinPer100g: 10, carbsPer100g: 20, fatsPer100g: 4 };
    const privateFood = await api("foods", { body: foodInput, status: 201 });
    assert.equal(privateFood.source, "personal");
    assert.equal((await api("foods?search=Personal%20recipe")).length, 1);
    assert.equal((await api("foods?search=Personal%20recipe", { token: other })).length, 0);
    await api("foods/" + privateFood.id, { token: other, status: 404 });
    await api("meals", { token: other, body: {
        name: "Forbidden meal", entries: [{ foodId: privateFood.id, quantityGrams: 100 }]
    }, status: 400 });
    await api("foods", { body: { ...foodInput, proteinPer100g: 200 }, status: 400 });
    await api("foods", { body: { ...foodInput, carbsPer100g: 99, fatsPer100g: 99 }, status: 400 });
});

test("meal editing is atomic, owner-scoped, and updates daily totals", async () => {
    const baseline = (await api("dashboard")).today.calories;
    const rice = (await api("foods?search=Demo%20rice"))[0];
    const dal = (await api("foods?search=Demo%20dal"))[0];
    const meal = await api("meals", { body: {
        name: "Multi-food meal", mealType: "Lunch", entries: [
            { foodId: rice.id, quantityGrams: 150 },
            { foodId: dal.id, quantityGrams: 100 }
        ]
    }, status: 201 });
    const path = "meals/" + meal.id;
    assert.equal((await api("dashboard")).today.calories, baseline + 305);
    const today = (await pool.query("SELECT CURRENT_DATE::text AS day")).rows[0].day;
    async function dayResponse(date, token = owner) {
        const r = await fetch(`http://127.0.0.1:${server.address().port}/api/meals?date=${date}`, {
            headers: { Authorization: "Bearer " + token }
        });
        assert.equal(r.status, 200);
        return r.json();
    }
    const initial = await dayResponse(today);
    const saved = initial.data.find(item => item.id === meal.id);
    assert.equal(saved.totals.calories, 305);
    assert.equal(saved.entries[0].food.caloriesPer100g, 130);
    assert.equal(initial.totals.calories, baseline + 305);
    const replacement = { name: "Updated lunch", mealType: "lunch", entries: [{ foodId: dal.id, quantityGrams: 200 }] };
    await api(path, { method: "PUT", body: replacement, token: other, status: 404 });
    await api(path, { method: "DELETE", token: other, status: 404 });
    await api(path, { method: "PUT", body: { ...replacement, entries: [...replacement.entries, { foodId: 2147483647, quantityGrams: 100 }] }, status: 400 });
    assert.deepEqual((await dayResponse(today)).data.find(item => item.id === meal.id), saved);
    await api(path, { method: "PUT", body: replacement });
    assert.equal((await api("dashboard")).today.calories, baseline + 220);
    assert.equal((await api("analytics?days=1")).nutrition[0].calories, baseline + 220);
    assert.equal((await dayResponse(today)).data.find(item => item.id === meal.id).entries.length, 1);
    assert.equal((await dayResponse(today, other)).totals.calories, 0);
    await api(path, { method: "DELETE" });
    assert.equal((await api("dashboard")).today.calories, baseline);
    assert.equal((await pool.query("SELECT COUNT(*) AS n FROM meal_entries WHERE meal_id = $1", [meal.id])).rows[0].n, "0");
});

test("meal date filter uses the same India day boundary as dashboard", async () => {
    const rice = (await api("foods?search=white%20rice"))[0];
    const meal = await api("meals", { body: { name: "Backdated rice",
        consumedAt: "2026-08-09T18:30:00.000Z", entries: [{ foodId: rice.id, quantityGrams: 100 }]
    }, status: 201 });
    assert.ok((await api("meals?date=2026-08-10")).some(m => m.id === meal.id));
    assert.ok(!(await api("meals?date=2026-08-09")).some(m => m.id === meal.id));
    await api("meals?date=2026-02-30", { status: 400 });
    await api("meals", { body: { name: "Invalid portion", entries: [{ foodId: rice.id, quantityGrams: 0.001 }] }, status: 400 });
});

test("water and weight logs support date-scoped CRUD, protect ownership and refresh dashboard", async () => {
    const today = (await pool.query("SELECT CURRENT_DATE::text AS day")).rows[0].day;
    const baseWater = (await api("dashboard")).today.waterMl;
    const first = await api("water", { body: { amountMl: 250 }, status: 201 });
    const second = await api("water", { body: { amountMl: 500 }, status: 201 });
    const old = await api("water", { body: { amountMl: 900, recordedAt: "2025-09-10T18:30:00.000Z" }, status: 201 });
    assert.deepEqual((await api("water?date=2025-09-11")).map(r => r.id), [old.id]);
    assert.equal((await api("water?date=2025-09-10")).length, 0);
    assert.equal((await api("water?date=" + today, { token: other })).length, 0);
    assert.equal((await api("dashboard")).today.waterMl, baseWater + 750);

    await api("water/" + first.id, { method: "PUT", token: other, body: { amountMl: 300 }, status: 404 });
    await api("water/" + first.id, { method: "DELETE", token: other, status: 404 });
    const edited = await api("water/" + first.id, { method: "PUT", body: { amountMl: 300 } });
    assert.equal(edited.recordedAt, first.recordedAt);
    await api("water/" + second.id, { method: "DELETE" });
    assert.equal((await api("dashboard")).today.waterMl, baseWater + 300);
    assert.equal((await api("analytics?days=1")).water[0].waterMl, baseWater + 300);

    const w1 = await api("weight", { body: { weight: 71.25 }, status: 201 });
    const w2 = await api("weight", { body: { weight: 70.5 }, status: 201 });
    assert.equal((await api("dashboard")).latestWeight, 70.5);
    assert.equal((await api("analytics?days=1")).weight.length, 1);
    assert.equal((await api("analytics?days=1")).weight[0].weight, 70.5);
    assert.equal((await api("weight?date=" + today, { token: other })).length, 0);
    await api("weight/" + w2.id, { method: "PUT", token: other, body: { weight: 69 }, status: 404 });
    await api("weight/" + w2.id, { method: "DELETE", token: other, status: 404 });
    await api("weight/" + w2.id, { method: "PUT", body: { weight: 70.75 } });
    assert.equal((await api("dashboard")).latestWeight, 70.75);
    await api("weight/" + w2.id, { method: "DELETE" });
    assert.equal((await api("dashboard")).latestWeight, 71.25);
    await api("weight/" + w1.id, { method: "DELETE" });
    assert.equal((await api("dashboard")).latestWeight, null);
});

test("health input rejects invalid dates, values, IDs and unauthenticated operations", async () => {
    for (const path of ["water", "weight", "goals"]) {
        await api(path, { token: "", status: 401 });
        await api(path, { body: {}, token: "", status: 401 });
        await api(path + "/1", { method: "DELETE", token: "", status: 401 });
        await api(path + "/1", { method: "PUT", body: {}, token: "", status: 401 });
        await api(path + "/bad-id", { method: "DELETE", status: 400 });
    }
    await api("water?date=2026-02-30", { status: 400 });
    await api("weight?date=2026-01-01&date=2026-01-02", { status: 400 });
    for (const amountMl of [0, -5, 1.5, "500", 10001])
        await api("water", { body: { amountMl }, status: 400 });
    for (const weight of [0, 0.001, -5, "70", 1000])
        await api("weight", { body: { weight }, status: 400 });
    await api("water", { body: { amountMl: 100, recordedAt: "2099-01-01T00:00:00.000Z" }, status: 400 });
    await api("goals", { body: { goalType: "unsupported", targetValue: 2, startDate: "2025-10-01" }, status: 400 });
    await api("goals", { body: { goalType: "workouts", targetValue: 0, startDate: "2025-10-01" }, status: 400 });
    await api("goals", { body: { goalType: "workouts", targetValue: 2, startDate: "2025-10-01", endDate: "2025-09-30" }, status: 400 });
});

test("goals compute live progress in the requested period from owner logs and support editing/deletion", async () => {
    const startDate = "2025-10-01", endDate = "2025-10-02";
    const makeGoal = (goalType, targetValue) => api("goals", {
        body: { goalType, targetValue, startDate, endDate }, status: 201
    });
    const sessions = await makeGoal("workouts", 2);
    const minutes = await makeGoal("workout_minutes", 60);
    const waterDays = await makeGoal("water_logged_days", 2);
    const future = await api("goals", { body: { goalType: "workouts", targetValue: 1, startDate: "2099-01-01" }, status: 201 });
    const find = async id => (await api("goals")).find(goal => goal.id === id);
    assert.equal((await find(sessions.id)).status, "ended");
    assert.equal((await find(future.id)).status, "upcoming");
    assert.deepEqual(await api("goals", { token: other }), []);
    await api("goals/" + sessions.id, { method: "PUT", token: other, body: { goalType: "workouts", targetValue: 1, startDate }, status: 404 });
    await api("goals/" + sessions.id, { method: "DELETE", token: other, status: 404 });
    const first = await api("workouts", { body: { ...base, duration: 20, performedAt: "2025-09-30T18:30:00.000Z" }, status: 201 });
    await api("workouts", { body: { ...base, duration: 40, performedAt: "2025-10-02T18:29:00.000Z" }, status: 201 });
    await api("workouts", { body: { ...base, duration: 80, performedAt: "2025-10-02T18:30:00.000Z" }, status: 201 });
    await api("workouts", { token: other, body: { ...base, duration: 600, performedAt: "2025-10-01T12:00:00.000Z" }, status: 201 });
    assert.equal((await find(sessions.id)).progress, 2);
    assert.equal((await find(sessions.id)).status, "completed");
    assert.equal((await find(minutes.id)).progress, 60);
    await api("workouts/" + first.id, { method: "DELETE" });
    assert.equal((await find(sessions.id)).progress, 1);
    assert.equal((await find(sessions.id)).status, "ended");

    await api("water", { body: { amountMl: 200, recordedAt: "2025-09-30T18:30:00.000Z" }, status: 201 });
    await api("water", { body: { amountMl: 500, recordedAt: "2025-10-01T06:30:00.000Z" }, status: 201 });
    await api("water", { token: other, body: { amountMl: 100, recordedAt: "2025-10-02T06:30:00.000Z" }, status: 201 });
    assert.equal((await find(waterDays.id)).progress, 1);
    await api("water", { body: { amountMl: 100, recordedAt: "2025-10-02T06:30:00.000Z" }, status: 201 });
    assert.equal((await find(waterDays.id)).progress, 2);
    await api("goals/" + sessions.id, { method: "PUT", body: { goalType: "workouts", targetValue: 1, startDate, endDate } });
    assert.equal((await find(sessions.id)).status, "completed");
    await api("goals/" + sessions.id, { method: "DELETE" });
    assert.equal(await find(sessions.id), undefined);
});

test("security headers, CORS allowlist, readiness and request size limit", async () => {
    const root = `http://127.0.0.1:${server.address().port}/api`;
    const live = await fetch(root + "/health");
    assert.equal(live.status, 200);
    assert.equal(live.headers.get("x-powered-by"), null);
    assert.equal(live.headers.get("x-content-type-options"), "nosniff");
    assert.equal(live.headers.get("cache-control"), "no-store");
    const ready = await fetch(root + "/ready");
    assert.equal(ready.status, 200);
    assert.equal((await ready.json()).database, "connected");
    const allowed = new URL(process.env.CLIENT_ORIGIN || "http://localhost:5173").origin;
    const cors = await fetch(root + "/dashboard", { headers: { Origin: allowed, Authorization: "Bearer " + owner } });
    assert.equal(cors.status, 200);
    assert.equal(cors.headers.get("access-control-allow-origin"), allowed);
    assert.equal(cors.headers.get("cache-control"), "no-store");
    const denied = await fetch(root + "/health", { headers: { Origin: "https://untrusted.example" } });
    assert.equal(denied.headers.get("access-control-allow-origin"), null);
    const preflight = await fetch(root + "/workouts", {
        method: "OPTIONS", headers: { Origin: allowed, "Access-Control-Request-Method": "PUT", "Access-Control-Request-Headers": "authorization,content-type" }
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get("access-control-allow-origin"), allowed);
    const oversized = await fetch(root + "/auth/register", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Large", email: "large@example.org", password: "x".repeat(120_000) })
    });
    assert.equal(oversized.status, 413);
    assert.match((await oversized.json()).message, /too large/i);
    const malformed = await fetch(root + "/auth/register", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{"
    });
    assert.equal(malformed.status, 400);
});

test("production config rejects invalid origins, weak secrets and unsafe proxy configuration", () => {
    const { getServerConfig } = require("../dist/config");
    const keys = ["NODE_ENV", "CLIENT_ORIGIN", "JWT_SECRET", "TRUST_PROXY_HOPS"];
    const before = Object.fromEntries(keys.map(key => [key, process.env[key]]));
    try {
        process.env.NODE_ENV = "production";
        process.env.CLIENT_ORIGIN = "http://localhost:5173";
        process.env.JWT_SECRET = "x".repeat(64);
        process.env.TRUST_PROXY_HOPS = "0";
        assert.throws(getServerConfig, /HTTPS CLIENT_ORIGIN/);
        process.env.CLIENT_ORIGIN = "https://rohfit.example";
        process.env.JWT_SECRET = "weak";
        assert.throws(getServerConfig, /JWT_SECRET/);
        process.env.JWT_SECRET = "x".repeat(64);
        process.env.TRUST_PROXY_HOPS = "true";
        assert.throws(getServerConfig, /TRUST_PROXY_HOPS/);
        process.env.TRUST_PROXY_HOPS = "1";
        assert.deepEqual(getServerConfig(), { production: true, clientOrigin: "https://rohfit.example", trustProxyHops: 1 });
    } finally {
        for (const key of keys) {
            if (before[key] === undefined) delete process.env[key];
            else process.env[key] = before[key];
        }
    }
});

test("bcrypt byte limit and failed-login throttling do not block authenticated activity", async () => {
    await api("auth/register", { body: { name: "Too Long", email: "long@example.org", password: "🙂".repeat(19) }, status: 400 });
    await api("auth/login", { body: { email: "missing@example.org", password: "🙂".repeat(19) }, status: 400 });
    const path = `http://127.0.0.1:${server.address().port}/api/auth/login`;
    let blocked = false;
    for (let i = 0; i < 13; i++) {
        const response = await fetch(path, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "missing@example.org", password: "incorrect-password" })
        });
        const result = await response.json();
        if (response.status === 429) {
            assert.ok(Number(response.headers.get("retry-after")) > 0);
            assert.match(result.message, /too many login attempts/i);
            blocked = true;
            break;
        }
        assert.equal(response.status, 401);
        assert.equal(result.message, "Invalid email or password");
    }
    assert.ok(blocked, "Repeated login failures should receive HTTP 429");
    assert.ok((await api("dashboard")).today);
});
