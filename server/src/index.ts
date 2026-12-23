import "dotenv/config"
import express from "express";
import pool from "./db";
import { logger } from "./middleware/logger";
import { errorHandler } from "./middleware/errorHandler";
import { notFound } from "./middleware/notFound";
import cors from "cors";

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

const app = express();
app.use(express.json());
const PORT = Number(process.env.PORT) || 8000;

app.use(logger);

//CORS Middleware

app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use("/api/workouts", workoutRoutes);
app.use("/api/auth", authRoutes);

// workout exercises
app.use("/api", workoutExerciseRoutes);

//workout sets
app.use("/api", workoutSetRoutes);

//workout details
app.use("/api", workoutDetailsRoutes);

//Food 
app.use("/api", foodRoutes);

//Meal
app.use("/api",mealRoutes);

//Health Tracking
app.use("/api", healthTrackingRoutes);

// Dashboard
app.use("/api",dashboardRoutes);

// Analytics
app.use("/api",analyticsRoutes);

//exercise
app.use("/api",exerciseRoutes);

//health endpoint
app.get("/api/health",(_req,res)=>{
    res.status(200).json({
        status:"OK",
        message:"RohFit API is running"
    });
});

//temporary database test route
app.get("/api/db-test", async (_req, res) => {
    try {
        const result = await pool.query("SELECT NOW() AS current_time");

        res.status(200).json({
            success: true,
            message: "PostgreSQL connected successfully",
            time: result.rows[0].current_time
        });
    } catch (error) {
        console.error("Database connection failed:", error);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});


app.use(notFound);
app.use(errorHandler);



app.listen(PORT,()=>{
    console.log(`RohFit server running at http://localhost:${PORT}`);
})