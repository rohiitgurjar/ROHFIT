import { z } from "zod";

const logTimestamp = z.string().datetime()
    .refine(value => Date.parse(value) <= Date.now() + 60_000, "Recorded time cannot be in the future")
    .optional();

export const healthDateSchema = z.iso.date().optional();

export const createWaterSchema = z.strictObject({
    amountMl: z.int().positive().max(10000),
    recordedAt: logTimestamp
});

export const createWeightSchema = z.strictObject({
    weight: z.number().min(0.01).max(999.99),
    recordedAt: logTimestamp
});

export const createGoalSchema = z.strictObject({
    goalType: z.enum(["workouts", "workout_minutes", "water_logged_days"]),
    targetValue: z.int().positive().max(1000000),
    startDate: z.iso.date(),
    endDate: z.iso.date().nullable().optional()
}).refine(
    data => !data.endDate || data.endDate >= data.startDate,
    { message: "End date must be on or after start date", path: ["endDate"] }
);
