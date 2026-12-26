import "dotenv/config"
import express from "express";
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

if (process.env.NODE_ENV === "production" &&
    (!process.env.CLIENT_ORIGIN || !process.env.JWT_SECRET ||
        !(process.env.DATABASE_URL || (process.env.DB_HOST && process.env.DB_NAME)))) {
    throw new Error("Set CLIENT_ORIGIN, JWT_SECRET and PostgreSQL connection settings");
}

const app = express();
app.use(express.json());
const PORT = Number(process.env.PORT) || 8000;

app.use(logger);

//CORS Middleware

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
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

app.use(notFound);
app.use(errorHandler);



export default app;

if (require.main === module) {
    app.listen(PORT, () => console.log(`RohFit listening on port ${PORT}`));
}
