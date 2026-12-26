import { useEffect, useState } from "react";

import { apiRequest } from "../services/api";
import { useAuth } from "../context/useAuth";

import { workoutTypes, workoutDay, dayToTimestamp } from "../types/workout";
import type { Exercise } from "../types/exercise";
import type {
  CompleteWorkoutInput,
  WorkoutExerciseInput,
} from "../types/completeWorkout";

type ExercisesResponse = {
  success: boolean;
  data: Exercise[];
};

type WorkoutBuilderProps = {
  onCreated?: (id: number) => void;
};

function WorkoutBuilder({ onCreated }: WorkoutBuilderProps) {
  const { token } = useAuth();

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selectedExercises, setSelectedExercises] = useState<
    WorkoutExerciseInput[]
  >([]);

  const [name, setName] = useState("");
  const [type, setType] = useState("strength");
  const [duration, setDuration] = useState("");
  const [performedOn, setPerformedOn] = useState(workoutDay);
  const [notes, setNotes] = useState("");
  const [exerciseSearch, setExerciseSearch] = useState("");

  const [loadingExercises, setLoadingExercises] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchExercises() {
      try {
        if (!token) return;

        const response = await apiRequest<ExercisesResponse>(
          "/exercises",
          { method: "GET" },
          token
        );

        setExercises(response.data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load exercises."
        );
      } finally {
        setLoadingExercises(false);
      }
    }

    fetchExercises();
  }, [token]);

  function addExercise(exerciseId: number) {
    const alreadyAdded = selectedExercises.some(
      (exercise) => exercise.exerciseId === exerciseId
    );

    if (alreadyAdded) return;

    setSelectedExercises((previous) => [
      ...previous,
      {
        exerciseId,
        orderIndex: previous.length + 1,
        sets: [
          {
            weight: 0,
            reps: 1,
            setOrder: 1,
          },
        ],
      },
    ]);
  }

  function removeExercise(exerciseId: number) {
    setSelectedExercises((previous) =>
      previous
        .filter((exercise) => exercise.exerciseId !== exerciseId)
        .map((exercise, index) => ({
          ...exercise,
          orderIndex: index + 1,
        }))
    );
  }

  function addSet(exerciseId: number) {
    setSelectedExercises((previous) =>
      previous.map((exercise) => {
        if (exercise.exerciseId !== exerciseId) {
          return exercise;
        }

        return {
          ...exercise,
          sets: [
            ...exercise.sets,
            {
              weight: 0,
              reps: 1,
              setOrder: exercise.sets.length + 1,
            },
          ],
        };
      })
    );
  }

  function removeSet(exerciseId: number, setOrder: number) {
    setSelectedExercises(previous =>
      previous.map(exercise => {
        if (exercise.exerciseId !== exerciseId) return exercise;

        return {
          ...exercise,
          sets: exercise.sets
            .filter(set => set.setOrder !== setOrder)
            .map((set, index) => ({ ...set, setOrder: index + 1 })),
        };
      })
    );
  }

  function updateSet(
    exerciseId: number,
    setOrder: number,
    field: "weight" | "reps",
    value: number
  ) {
    setSelectedExercises((previous) =>
      previous.map((exercise) => {
        if (exercise.exerciseId !== exerciseId) {
          return exercise;
        }

        return {
          ...exercise,
          sets: exercise.sets.map((set) =>
            set.setOrder === setOrder
              ? { ...set, [field]: value }
              : set
          ),
        };
      })
    );
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!token) {
      setError("Please log in first.");
      return;
    }

    setError("");
    setSaving(true);

    try {
      const metadata: Omit<CompleteWorkoutInput, "exercises"> = {
        name: name.trim(),
        type,
        duration: Number(duration),
        performedAt: performedOn === workoutDay() ? new Date().toISOString() : dayToTimestamp(performedOn),
        notes: notes.trim(),
      };
      const hasExercises = selectedExercises.length > 0;
      const payload = hasExercises ? { ...metadata, exercises: selectedExercises } : metadata;

      const response = await apiRequest<{ data: { id: number } }>(
        hasExercises ? "/workouts/complete" : "/workouts",
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
        token
      );

      setName("");
      setType("strength");
      setDuration("");
      setPerformedOn(workoutDay());
      setNotes("");
      setExerciseSearch("");
      setSelectedExercises([]);

      onCreated?.(response.data.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create workout."
      );
    } finally {
      setSaving(false);
    }
  }

  const matchingExercises = exercises.filter(exercise =>
    [exercise.name, exercise.muscleGroup, exercise.equipment ?? ""].some(value =>
      value.toLowerCase().includes(exerciseSearch.trim().toLowerCase())
    )
  );

  return (
    <form className="workout-builder" onSubmit={handleSubmit}>
      <div>
        <p className="eyebrow">WORKOUT TRACKER</p>
        <h2>Log a workout</h2>
        <p className="builder-description">Record a session, with exercises and sets if needed.</p>
      </div>

      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}

      <label>
        Workout name
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          minLength={3}
          maxLength={100}
          placeholder="Push Day"
          required
        />
      </label>

      <label>
        Workout type
        <select
          value={type}
          onChange={(event) => setType(event.target.value)}
        >
          {workoutTypes.map(value => (
            <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>
          ))}
        </select>
      </label>

      <label>
        Duration (minutes)
        <input
          type="number"
          min="1"
          value={duration}
          onChange={(event) => setDuration(event.target.value)}
          required
        />
      </label>

      <div className="workout-fields">
        <label>
          Workout date
          <input type="date" required value={performedOn}
            onChange={event => setPerformedOn(event.target.value)} />
        </label>
        <label>
          Notes (optional)
          <textarea maxLength={1000} rows={2} value={notes}
            onChange={event => setNotes(event.target.value)}
            placeholder="How did this session go?" />
        </label>
      </div>

      <div className="exercise-picker">
        <h3>Exercises (optional)</h3>
        <label>
          Find exercise
          <input value={exerciseSearch} onChange={event => setExerciseSearch(event.target.value)} placeholder="Name, muscle or equipment" />
        </label>

        {loadingExercises ? (
          <p>Loading exercises...</p>
        ) : (
          <div className="exercise-options">
            {!exercises.length && <p>No exercises available. Ask the site owner to load the exercise catalogue.</p>}
            {exercises.length > 0 && !matchingExercises.length && <p>No matching exercises.</p>}
            {matchingExercises.map((exercise) => (
              <button
                key={exercise.id}
                type="button"
                disabled={saving || selectedExercises.some(item => item.exerciseId === exercise.id)}
                onClick={() => addExercise(exercise.id)}
              >
                {exercise.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="selected-exercises">
        {selectedExercises.map((selectedExercise) => {
          const exercise = exercises.find(
            (item) => item.id === selectedExercise.exerciseId
          );

          if (!exercise) return null;

          return (
            <div
              className="builder-exercise"
              key={selectedExercise.exerciseId}
            >
              <div className="builder-exercise-header">
                <div>
                  <h3>{exercise.name}</h3>
                  <p>
                    {exercise.muscleGroup}
                    {exercise.equipment
                      ? ` • ${exercise.equipment}`
                      : ""}
                  </p>
                </div>

                <button
                  type="button"
                  className="delete-button"
                  onClick={() =>
                    removeExercise(selectedExercise.exerciseId)
                  }
                >
                  Remove
                </button>
              </div>

              <div className="sets-header">
                <span>Set</span>
                <span>Weight (kg)</span>
                <span>Reps</span>
                <span>Actions</span>
              </div>

              {selectedExercise.sets.map((set) => (
                <div className="set-row" key={set.setOrder}>
                  <span>#{set.setOrder}</span>

                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={set.weight}
                    onChange={(event) =>
                      updateSet(
                        selectedExercise.exerciseId,
                        set.setOrder,
                        "weight",
                        Number(event.target.value)
                      )
                    }
                  />

                  <input
                    type="number"
                    min="1"
                    value={set.reps}
                    onChange={(event) =>
                      updateSet(
                        selectedExercise.exerciseId,
                        set.setOrder,
                        "reps",
                        Number(event.target.value)
                      )
                    }
                  />
                  <button
                    type="button"
                    className="delete-button builder-delete-set"
                    aria-label={`Delete set ${set.setOrder}`}
                    disabled={saving}
                    onClick={() => removeSet(selectedExercise.exerciseId, set.setOrder)}
                  >
                    Delete
                  </button>
                </div>
              ))}

              <button
                type="button"
                className="add-set-button"
                onClick={() =>
                  addSet(selectedExercise.exerciseId)
                }
              >
                + Add Set
              </button>
            </div>
          );
        })}
      </div>

      <button
        className="add-workout-button"
        type="submit"
        disabled={saving}
      >
        {saving ? "Saving..." : selectedExercises.length ? "Save Complete Workout" : "Save Workout"}
      </button>
    </form>
  );
}

export default WorkoutBuilder;