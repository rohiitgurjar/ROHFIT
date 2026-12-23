import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/useAuth";
import type { WorkoutDetails as WorkoutDetailsType } from "../types/workoutDetails";

type WorkoutDetailsProps = {
  workoutId: number;
  onClose: () => void;
};

export default function WorkoutDetails({
  workoutId,
  onClose,
}: WorkoutDetailsProps) {
  const { token } = useAuth();

  const [workout, setWorkout] = useState<WorkoutDetailsType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadWorkoutDetails = async () => {
      if (!token) return;

      try {
        setLoading(true);
        setError("");

        const response = await apiRequest<{
          success: boolean;
          data: WorkoutDetailsType;
        }>(`/workouts/${workoutId}/details`, {}, token);

        setWorkout(response.data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load workout details"
        );
      } finally {
        setLoading(false);
      }
    };

    loadWorkoutDetails();
  }, [workoutId, token]);

  if (loading) {
    return (
      <section className="workout-details">
        <p>Loading workout details...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="workout-details">
        <p className="error-message">{error}</p>
        <button onClick={onClose}>Close</button>
      </section>
    );
  }

  if (!workout) {
    return null;
  }

  return (
    <section className="workout-details">
      <div className="workout-details-header">
        <div>
          <h2>{workout.name}</h2>

          <p>
            {workout.type} • {workout.duration} min
          </p>

          {workout.performedAt && (
            <small>
              Performed:{" "}
              {new Date(workout.performedAt).toLocaleString()}
            </small>
          )}
        </div>

        <button onClick={onClose}>Close</button>
      </div>

      {workout.notes && (
        <div className="workout-notes">
          <strong>Notes</strong>
          <p>{workout.notes}</p>
        </div>
      )}

      <div className="workout-exercises-list">
        {workout.exercises.map((exercise) => (
          <div className="workout-exercise-detail" key={exercise.id}>
            <div className="exercise-detail-header">
              <div>
                <h3>{exercise.exerciseName}</h3>

                <span>
                  {exercise.muscleGroup}
                  {exercise.equipment
                    ? ` • ${exercise.equipment}`
                    : ""}
                </span>
              </div>
            </div>

            <div className="sets-table">
              <div className="sets-table-header">
                <span>Set</span>
                <span>Weight</span>
                <span>Reps</span>
              </div>

              {exercise.sets.map((set) => (
                <div className="sets-table-row" key={set.id}>
                  <span>{set.setOrder}</span>
                  <span>{set.weight} kg</span>
                  <span>{set.reps}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}