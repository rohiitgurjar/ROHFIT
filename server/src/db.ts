import "dotenv/config";
import { Pool } from "pg";

// Use one reporting timezone for SQL CURRENT_DATE and timestamptz::date.
const pool = new Pool({
    ...(process.env.DATABASE_URL
        ? { connectionString: process.env.DATABASE_URL }
        : {
            host: process.env.DB_HOST,
            port: Number(process.env.DB_PORT || 5432),
            database: process.env.DB_NAME,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD || undefined,
        }),
    connectionTimeoutMillis: 5000,
    statement_timeout: 15000,
    options: "-c timezone=Asia/Kolkata"
});

// An idle connection can fail when the managed database disconnects.
pool.on("error", () => console.error("PostgreSQL idle connection closed unexpectedly."));

export default pool;
