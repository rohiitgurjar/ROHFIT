export const workoutTypes = [
  "cardio", "strength", "flexibility", "hypertrophy", "mobility",
] as const;

export type WorkoutType = typeof workoutTypes[number];

export function normalizeWorkoutType(value: string): WorkoutType | "other" {
  return workoutTypes.find(type => type === value.trim().toLowerCase()) ?? "other";
}

export type Workout = {
  id: number;
  name: string;
  type: WorkoutType | "other";
  duration: number;
  date: string;
  performedOn: string;
  notes: string;
};

export type NewWorkout = Pick<Workout, "name" | "type" | "duration"> & {
  performedAt?: string;
  notes?: string;
};

export type ApiWorkout = {
  id: number | string;
  name: string;
  type: string;
  duration: number;
  performed_at: string | null;
  created_at: string;
  notes: string | null;
};

export type WorkoutPageResponse = {
  success: boolean;
  data: ApiWorkout[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

export function workoutDay(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  return ["year", "month", "day"].map(type => parts.find(part => part.type === type)?.value).join("-");
}

export function dayToTimestamp(day: string) {
  return new Date(day + "T00:00:00+05:30").toISOString();
}

export function toWorkout(workout: ApiWorkout): Workout {
  const date = new Date(workout.performed_at ?? workout.created_at);
  return {
    id: Number(workout.id),
    name: workout.name,
    type: normalizeWorkoutType(workout.type),
    duration: Number(workout.duration),
    date: date.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }),
    performedOn: workoutDay(date),
    notes: workout.notes ?? "",
  };
}
