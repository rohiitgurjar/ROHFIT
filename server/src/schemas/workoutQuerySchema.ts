import { z } from "zod";

const integer = (max: number, min = 1) =>
    z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(min).max(max));

export const workoutQuerySchema = z.object({
    search: z.string().trim().max(100).optional(),
    type: z.string().trim().toLowerCase().max(50).optional(),
    minDuration: integer(2147483647, 0).optional(),
    from: z.string().date().optional(),
    to: z.string().date().optional(),
    sortBy: z.enum(["date", "duration"]).optional(),
    order: z.enum(["asc", "desc"]).optional(),
    page: integer(1000000).optional(),
    limit: integer(100).optional()
}).refine(q => !q.from || !q.to || q.from <= q.to, {
    message: "The start date must be before or equal to the end date",
    path: ["to"]
});

export type WorkoutQuery = z.infer<typeof workoutQuerySchema>;
