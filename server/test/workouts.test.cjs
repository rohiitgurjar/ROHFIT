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
    assert.equal((await pool.query("SELECT * FROM foods")).rowCount, 0);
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
    const foods = await api("foods");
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
