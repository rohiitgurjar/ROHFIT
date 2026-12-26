import { useEffect, useState } from "react";

import { apiRequest } from "../services/api";
import { useAuth } from "../context/useAuth";
import type { WorkoutDetails as WorkoutDetailsType } from "../types/workoutDetails";
import type { Exercise } from "../types/exercise";

type WorkoutDetailsProps = {
  workoutId: number;
  onClose: () => void;
};

type WorkoutDetailsResponse = {
  success: boolean;
  data: WorkoutDetailsType;
};

type ExercisesResponse = {
  success: boolean;
  data: Exercise[];
};

function WorkoutDetails({
  workoutId,
  onClose,
}: WorkoutDetailsProps) {
  const { token } = useAuth();

  const [workout, setWorkout] =
    useState<WorkoutDetailsType | null>(null);

  const [exercises, setExercises] = useState<Exercise[]>([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  const [editingSetId, setEditingSetId] =
    useState<number | null>(null);

  const [editWeight, setEditWeight] = useState("");
  const [editReps, setEditReps] = useState("");

  const loadWorkout = async () => {
    if (!token) return;

    try {
      setLoading(true);
      setError("");

      const response = await apiRequest<WorkoutDetailsResponse>(
        `/workouts/${workoutId}/details`,
        {},
        token
      );

      setWorkout(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load workout"
      );
    } finally {
      setLoading(false);
    }
  };

  const loadExercises = async () => {
    if (!token) return;

    try {
      const response = await apiRequest<ExercisesResponse>(
        "/exercises",
        {},
        token
      );

      setExercises(response.data);
    } catch (err) {
      console.error("Failed to load exercises:", err);
    }
  };

  useEffect(() => {
    loadWorkout();
    loadExercises();
  }, [workoutId, token]);

  const handleDeleteSet = async (setId: number) => {
    if (!token) return;

    if (!window.confirm("Delete this set?")) {
      return;
    }

    try {
      setActionLoading(true);
      setError("");

      await apiRequest(
        `/workout-sets/${setId}`,
        {
          method: "DELETE",
        },
        token
      );

      await loadWorkout();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to delete set"
      );
    } finally {
      setActionLoading(false);
    }
  };

  const startEditSet = (
    setId: number,
    weight: number,
    reps: number
  ) => {
    setEditingSetId(setId);
    setEditWeight(String(weight));
    setEditReps(String(reps));
  };

  const cancelEditSet = () => {
    setEditingSetId(null);
    setEditWeight("");
    setEditReps("");
  };

  const handleUpdateSet = async (
    setId: number,
    setOrder: number
  ) => {
    if (!token) return;

    const weight = Number(editWeight);
    const reps = Number(editReps);

    if (
      !Number.isFinite(weight) ||
      weight < 0 ||
      !Number.isInteger(reps) ||
      reps <= 0
    ) {
      setError("Enter a valid weight and reps.");
      return;
    }

    try {
      setActionLoading(true);
      setError("");

      await apiRequest(
        `/workout-sets/${setId}`,
        {
          method: "PUT",
          body: JSON.stringify({
            weight,
            reps,
            setOrder,
          }),
        },
        token
      );

      cancelEditSet();
      await loadWorkout();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update set"
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteExercise = async (
    workoutExerciseId: number
  ) => {
    if (!token) return;

    if (
      !window.confirm(
        "Remove this exercise and all its sets from the workout?"
      )
    ) {
      return;
    }

    try {
      setActionLoading(true);
      setError("");

      await apiRequest(
        `/workout-exercises/${workoutExerciseId}`,
        {
          method: "DELETE",
        },
        token
      );

      await loadWorkout();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to remove exercise"
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddSet = async (
    workoutExerciseId: number,
    currentSetCount: number
  ) => {
    if (!token) return;

    try {
      setActionLoading(true);
      setError("");

      await apiRequest(
        `/workout-exercises/${workoutExerciseId}/sets`,
        {
          method: "POST",
          body: JSON.stringify({
            weight: 0,
            reps: 1,
            setOrder: currentSetCount + 1,
          }),
        },
        token
      );

      await loadWorkout();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to add set"
      );
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <section className="workout-details">
        <p>Loading workout details...</p>
      </section>
    );
  }

  if (!workout) {
    return (
      <section className="workout-details">
        <p>{error || "Workout not found."}</p>
        <button onClick={onClose}>Close</button>
      </section>
    );
  }

  return (
    <section className="workout-details">
      <div className="workout-details-header">
        <div>
          <h2>{workout.name}</h2>
          <p>
            {workout.type} · {workout.duration} minutes
          </p>

          {workout.performedAt && (
            <p>
              Performed:{" "}
              {new Date(
                workout.performedAt
              ).toLocaleString()}
            </p>
          )}
        </div>

        <button onClick={onClose}>Close</button>
      </div>

      {error && (
        <p className="workout-details-error">
          {error}
        </p>
      )}

      {workout.notes && (
        <div className="workout-notes">
          <strong>Notes</strong>
          <p>{workout.notes}</p>
        </div>
      )}

      <div className="workout-exercises-list">
        {workout.exercises.length === 0 ? (
          <p>No exercises in this workout.</p>
        ) : (
          workout.exercises.map((exercise) => (
            <div
              key={exercise.id}
              className="workout-exercise-detail"
            >
              <div className="exercise-detail-header">
                <div>
                  <h3>{exercise.exerciseName}</h3>

                  <span>
                    {exercise.muscleGroup}
                    {exercise.equipment
                      ? ` · ${exercise.equipment}`
                      : ""}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    handleDeleteExercise(exercise.id)
                  }
                  disabled={actionLoading}
                >
                  Remove
                </button>
              </div>

              <div className="sets-table">
                <div className="sets-table-header">
                  <span>Set</span>
                  <span>Weight</span>
                  <span>Reps</span>
                </div>

                {exercise.sets.map((set) => (
                  <div
                    key={set.id}
                    className="sets-table-row"
                  >
                    {editingSetId === set.id ? (
                      <>
                        <span>{set.setOrder}</span>

                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={editWeight}
                          onChange={(event) =>
                            setEditWeight(
                              event.target.value
                            )
                          }
                        />

                        <div>
                          <input
                            type="number"
                            min="1"
                            step="1"
                            value={editReps}
                            onChange={(event) =>
                              setEditReps(
                                event.target.value
                              )
                            }
                          />

                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSet(
                                set.id,
                                set.setOrder
                              )
                            }
                            disabled={actionLoading}
                          >
                            Save
                          </button>

                          <button
                            type="button"
                            onClick={cancelEditSet}
                            disabled={actionLoading}
                          >
                            Cancel
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <span>{set.setOrder}</span>
                        <span>{set.weight} kg</span>
                        <span>{set.reps}</span>

                        <div className="set-actions">
                          <button
                            type="button"
                            onClick={() =>
                              startEditSet(
                                set.id,
                                set.weight,
                                set.reps
                              )
                            }
                            disabled={actionLoading}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteSet(set.id)
                            }
                            disabled={actionLoading}
                          >
                            Delete
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  handleAddSet(
                    exercise.id,
                    exercise.sets.length
                  )
                }
                disabled={actionLoading}
              >
                + Add Set
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export default WorkoutDetails;