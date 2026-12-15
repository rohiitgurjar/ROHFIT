
import type { Workout } from "../types/workout";

type WorkoutCardProps = {
  workout: Workout;
  onDelete: (id: number) => void;
  isDeleting: boolean;
};

function WorkoutCard({
  workout,
  onDelete,
  isDeleting,
}: WorkoutCardProps) {
  const icon =
    workout.type === "cardio"
      ? "🏃"
      : workout.type === "strength"
      ? "🏋️"
      : "🧘";

  return (
    <div className="workout-card">
      <div className="workout-info">
        <div className="workout-icon">{icon}</div>

        <div>
          <h3>{workout.name}</h3>
          <p>
            {workout.type} · {workout.date}
          </p>
        </div>
      </div>

      <div className="workout-actions">
        <span className="workout-duration">
          {workout.duration} min
        </span>

        <button
          type="button"
          className="delete-button"
          onClick={() => onDelete(workout.id)}
          disabled={isDeleting}
          aria-label={`Delete ${workout.name}`}
        >
          {isDeleting ? "Deleting..." : "Delete"}
        </button>
      </div>
    </div>
  );
}

export default WorkoutCard;
