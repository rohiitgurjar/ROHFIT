
import { useState } from "react";
import type { FormEvent } from "react";
import type { NewWorkout, Workout } from "../types/workout";

type WorkoutFormProps = {
  onAddWorkout: (workout: NewWorkout) => Promise<void>;
  isAdding: boolean;
};

function WorkoutForm({ onAddWorkout, isAdding }: WorkoutFormProps) {
  const [name, setName] = useState("");
  const [type, setType] = useState<Workout["type"]>("cardio");
  const [duration, setDuration] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const workoutDuration = Number(duration);

    if (
      !name.trim() ||
      !Number.isInteger(workoutDuration) ||
      workoutDuration <= 0
    ) {
      return;
    }

    const newWorkout: NewWorkout = {
      name: name.trim(),
      type,
      duration: workoutDuration,
    };

    try {
      await onAddWorkout(newWorkout);

      // Clear fields only after the API request succeeds.
      setName("");
      setType("cardio");
      setDuration("");
    } catch {
      // Dashboard displays the API error.
      // Keep the entered values so the user can retry.
    }
  }

  return (
    <form className="workout-form" onSubmit={handleSubmit}>
      <h2>Add a Workout</h2>

      <label htmlFor="workout-name">Workout name</label>
      <input
        id="workout-name"
        type="text"
        placeholder="e.g. Morning Running"
        value={name}
        onChange={(event) => setName(event.target.value)}
        required
        minLength={3}
        maxLength={100}
      />

      <label htmlFor="workout-type">Workout type</label>
      <select
        id="workout-type"
        value={type}
        onChange={(event) =>
          setType(event.target.value as Workout["type"])
        }
      >
        <option value="cardio">Cardio</option>
        <option value="strength">Strength</option>
        <option value="flexibility">Flexibility</option>
      </select>

      <label htmlFor="workout-duration">Duration (minutes)</label>
      <input
        id="workout-duration"
        type="number"
        placeholder="30"
        value={duration}
        onChange={(event) => setDuration(event.target.value)}
        min="1"
        step="1"
        required
      />

      <button
        type="submit"
        className="add-workout-button"
        disabled={isAdding}
      >
        {isAdding ? "Adding..." : "Add Workout"}
      </button>
    </form>
  );
}

export default WorkoutForm;
