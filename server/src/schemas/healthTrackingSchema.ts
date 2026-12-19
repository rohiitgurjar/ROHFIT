import { z } from "zod";

export const createWaterSchema = z.object({
    amountMl: z.coerce.number().int().positive(),
    recordedAt: z.string().datetime().optional()
});

export const createWeightSchema = z.object({
    weight: z.coerce.number().positive(),
    recordedAt: z.string().datetime().optional()
});

export const createGoalSchema = z.object({
    goalType: z.string().trim().min(1).max(50),
    targetValue: z.coerce.number().nonnegative(),
    startDate: z.string().date(),
    endDate: z.string().date().optional()
}).refine(
    data => !data.endDate || data.endDate >= data.startDate,
    {
        message: "endDate must be on or after startDate",
        path: ["endDate"]
    }
);