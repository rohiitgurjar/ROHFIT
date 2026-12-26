import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";

import { getServerConfig } from "./config";
import pool from "./db";
import { logger } from "./middleware/logger";
import { errorHandler } from "./middleware/errorHandler";
import { notFound } from "./middleware/notFound";
import { apiLimiter } from "./middleware/rateLimits";

import workoutRoutes from "./routes/workoutRoutes";
import authRoutes from "./routes/authRoutes";
import workoutExerciseRoutes from "./routes/workoutExerciseRoutes";
import workoutSetRoutes from "./routes/workoutSetRoutes";
import workoutDetailsRoutes from "./routes/workoutDetailsRoutes";
import foodRoutes from "./routes/foodRoutes";
import mealRoutes from "./routes/mealRoutes";
import healthTrackingRoutes from "./routes/healthTrackingRoutes";
import dashboardRoutes from "./routes/dashboardRoutes";
import analyticsRoutes from "./routes/analyticsRoutes";
import exerciseRoutes from "./routes/exerciseRoutes";

const config = getServerConfig();
const app = express();
const PORT = Number(process.env.PORT) || 8000;

app.disable("x-powered-by");
app.set("trust proxy", config.trustProxyHops || false);
app.use(helmet({ strictTransportSecurity: config.production ? undefined : false }));
app.use(logger);

app.use(cors({
    origin: (origin, callback) => callback(null, origin === config.clientOrigin),
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["RateLimit", "RateLimit-Policy", "Retry-After"]
}));

// Liveness does not depend on the database. Readiness checks connectivity.
app.get("/api/health", (_req, res) => {
    res.set("Cache-Control", "no-store").json({ status: "OK", message: "RohFit API is running" });
});
// Reject abusive requests before parsing. Prevent cached private API responses.
app.use("/api", (_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
app.use("/api", apiLimiter);
app.get("/api/ready", async (_req, res) => {
    res.set("Cache-Control", "no-store");
    try {
        await pool.query("SELECT 1");
        res.json({ status: "OK", database: "connected" });
    } catch {
        res.status(503).json({ status: "unavailable", database: "unavailable" });
    }
});

app.use(express.json({ limit: "100kb" }));

app.use("/api/workouts", workoutRoutes);
app.use("/api/auth", authRoutes);
app.use("/api", workoutExerciseRoutes, workoutSetRoutes, workoutDetailsRoutes);
app.use("/api", foodRoutes, mealRoutes, healthTrackingRoutes);
app.use("/api", dashboardRoutes, analyticsRoutes, exerciseRoutes);

app.use(notFound);
app.use(errorHandler);
export default app;

if (require.main === module) {
    app.listen(PORT, () => console.log(`RohFit listening on port ${PORT}`));
}
