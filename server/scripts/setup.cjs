const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const pool = require("../dist/db").default;

async function setup({ demo = false } = {}) {
    const files = ["migrations/001_complete_fitness_schema.sql", "migrations/002_food_catalogue.sql", "seeds/catalog.sql", "seeds/foods.sql"];
    if (demo) {
        if (process.env.NODE_ENV === "production" || process.env.DATABASE_URL ||
            !["localhost", "127.0.0.1", "::1"].includes(process.env.DB_HOST)) {
            throw new Error("Demo foods require a local development database");
        }
        files.push("seeds/demo-foods.sql");
    }
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        for (const file of files) {
            await client.query(readFileSync(join(__dirname, "..", file), "utf8"));
        }
        await client.query("COMMIT");
    } catch (err) {
        await client.query("ROLLBACK");
        throw err;
    } finally {
        client.release();
    }
}

if (require.main === module) {
    setup({ demo: process.argv.includes("--demo") }).then(() => console.log("RohFit schema and catalogue ready"))
        .catch(err => { console.error(err.message); process.exitCode = 1; })
        .finally(() => pool.end());
}
module.exports = setup;
