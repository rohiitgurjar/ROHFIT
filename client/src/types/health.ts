export type HealthKind = "water" | "weight";
export type HealthRecord = { id: number; recordedAt: string; amountMl?: number; weight?: number };
export const goalDefinitions = {
  workouts: { label: "Workout sessions", unit: "sessions" },
  workout_minutes: { label: "Workout duration", unit: "min" },
  water_logged_days: { label: "Days with water logs", unit: "days" }
} as const;
export type GoalType = keyof typeof goalDefinitions;
export function isGoalType(value: string): value is GoalType {
  return Object.hasOwn(goalDefinitions, value);
}
export type Goal = {
  id: number;
  goalType: string;
  targetValue: number;
  startDate: string;
  endDate: string | null;
  progress: number | null;
  status: "upcoming" | "active" | "completed" | "ended" | "untracked" | null;
};
