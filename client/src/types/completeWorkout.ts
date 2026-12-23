export type WorkoutSetInput = {
  weight: number;
  reps: number;
  setOrder: number;
};

export type WorkoutExerciseInput = {
  exerciseId: number;
  orderIndex: number;
  sets: WorkoutSetInput[];
};

export type CompleteWorkoutInput = {
  name: string;
  type: string;
  duration: number;
  performedAt?: string;
  notes?: string;
  exercises: WorkoutExerciseInput[];
};