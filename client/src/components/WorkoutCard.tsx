import { workoutTypes, dayToTimestamp } from "../types/workout";
import { useState } from "react";
import type { FormEvent } from "react";

import type { NewWorkout, Workout } from "../types/workout";

type WorkoutCardProps = {
  workout: Workout;
  onDelete: (id: number) => void;
  isDeleting: boolean;
  onUpdate: (id: number, data: NewWorkout) => Promise<void>;
  isUpdating: boolean;
  onClick?: () => void;
};

function WorkoutCard({
  workout,
  onDelete,
  isDeleting,
  onUpdate,
  isUpdating,
  onClick,
}: WorkoutCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(workout.name);
  const [type, setType] = useState<Workout["type"]>(workout.type);
  const [duration, setDuration] = useState(String(workout.duration));
  const [performedOn, setPerformedOn] = useState(workout.performedOn);
  const [notes, setNotes] = useState(workout.notes);

  const icon =
    workout.type === "cardio"
      ? "🏃"
      : workout.type === "strength"
      ? "🏋️"
      : "🧘";

  function startEditing() {
    setName(workout.name);
    setType(workout.type);
    setDuration(String(workout.duration));
    setPerformedOn(workout.performedOn);
    setNotes(workout.notes);
    setIsEditing(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const workoutDuration = Number(duration);

    if (
      type === "other" ||
      name.trim().length < 3 ||
      name.trim().length > 100 ||
      !Number.isInteger(workoutDuration) ||
      workoutDuration <= 0
    ) {
      return;
    }

    try {
      await onUpdate(workout.id, {
        name: name.trim(),
        type,
        duration: workoutDuration,
        ...(performedOn !== workout.performedOn ? { performedAt: dayToTimestamp(performedOn) } : {}),
        notes: notes.trim(),
      });

      setIsEditing(false);
    } catch {
      // Dashboard displays the API error.
      // Keep the form open so the user can retry.
    }
  }

  return (
    <div className="workout-card">
      {isEditing ? (
        <form className="workout-edit-form" onSubmit={handleSubmit}>
          <h3>Edit Workout</h3>

          <label htmlFor={`name-${workout.id}`}>Workout name</label>
          <input
            id={`name-${workout.id}`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            minLength={3}
            maxLength={100}
            required
          />

          <label htmlFor={`type-${workout.id}`}>Workout type</label>
          <select
            id={`type-${workout.id}`}
            value={type}
            onChange={(event) =>
              setType(event.target.value as Workout["type"])
            }
          >
            {type === "other" && <option disabled value="other">Select a type</option>}
            {workoutTypes.map(value => (
              <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>
            ))}
          </select>

          <label htmlFor={`duration-${workout.id}`}>
            Duration (minutes)
          </label>
          <input
            id={`duration-${workout.id}`}
            type="number"
            min="1"
            step="1"
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
            required
          />

          <label htmlFor={`day-${workout.id}`}>Workout date</label>
          <input id={`day-${workout.id}`} type="date" required value={performedOn}
            onChange={event => setPerformedOn(event.target.value)} />
          <label htmlFor={`notes-${workout.id}`}>Notes (optional)</label>
          <textarea id={`notes-${workout.id}`} rows={2} maxLength={1000} value={notes}
            onChange={event => setNotes(event.target.value)} />

          <button type="submit" className="add-workout-button" disabled={isUpdating || type === "other"}>
            {isUpdating ? "Saving..." : "Save Changes"}
          </button>

          <button
            type="button" className="secondary-button"
            onClick={() => setIsEditing(false)}
            disabled={isUpdating}
          >
            Cancel
          </button>
        </form>
      ) : (
        <>
          <div
            className="workout-info workout-info-clickable"
            onClick={onClick}
            role={onClick ? "button" : undefined}
            tabIndex={onClick ? 0 : undefined}
            onKeyDown={(event) => {
              if (onClick && (event.key === "Enter" || event.key === " ")) {
                event.preventDefault();
                onClick();
              }
            }}
          >
            <div className="workout-icon">{icon}</div>

            <div>
              <h3>{workout.name}</h3>
              <p>
                {workout.type} · {workout.date}
              </p>
              {workout.notes && <p className="workout-card-note">{workout.notes}</p>}
            </div>
          </div>

          <div className="workout-actions">
            <span className="workout-duration">
              {workout.duration} min
            </span>

            <button
              type="button" className="secondary-button"
              onClick={startEditing}
              disabled={isDeleting || isUpdating}
            >
              Edit
            </button>

            <button
              type="button"
              className="delete-button"
              onClick={() => {
                if (window.confirm("Delete this workout and all its sets?")) onDelete(workout.id);
              }}
              disabled={isDeleting || isUpdating}
              aria-label={`Delete ${workout.name}`}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default WorkoutCard;