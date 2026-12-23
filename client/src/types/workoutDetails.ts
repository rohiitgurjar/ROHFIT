export type WorkoutSet = {
  id: number;
  weight: number;
  reps: number;
  setOrder: number;
};

export type WorkoutExercise = {
  id: number;
  exerciseId: number;
  exerciseName: string;
  muscleGroup: string;
  equipment: string | null;
  orderIndex: number;
  sets: WorkoutSet[];
};

export type WorkoutDetails = {
  id: number;
  name: string;
  type: string;
  duration: number;
  performedAt: string | null;
  createdAt: string;
  notes: string | null;
  exercises: WorkoutExercise[];
};