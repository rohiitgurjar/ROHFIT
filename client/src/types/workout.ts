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
};

export type NewWorkout = Pick<Workout , 'name' | 'type' | 'duration'>