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
    options: "-c timezone=Asia/Kolkata"
});

export default pool;
