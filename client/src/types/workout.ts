export type Workout = {
  id: number;
  name: string;
  type: "cardio" | "strength" | "flexibility";
  duration: number;
  date: string;
};

export type NewWorkout = Pick<Workout , 'name' | 'type' | 'duration'>