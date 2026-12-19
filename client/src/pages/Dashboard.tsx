
import { useEffect, useState } from "react";

import StatCard from "../components/StatCard";
import WorkoutCard from "../components/WorkoutCard";
import WorkoutForm from "../components/WorkoutForm";

import { apiRequest } from "../services/api";
import { useAuth } from "../context/useAuth";

import type { Workout, NewWorkout } from "../types/workout";

type ApiWorkout = {
  id: number | string;
  name: string;
  type: Workout["type"];
  duration: number;
  created_at: string;
};

type WorkoutsResponse = {
  success: boolean;
  data: ApiWorkout[];
};

type CreateWorkoutResponse = {
  success: boolean;
  data: ApiWorkout;
};

type DeleteWorkoutResponse = {
  success: boolean;
  message?: string;
};

type UpdateWorkoutResponse = {
  success: boolean;
  message: string;
  data: ApiWorkout;
};

function toWorkout(workout: ApiWorkout): Workout {
  return {
    id: Number(workout.id),
    name: workout.name,
    type: workout.type,
    duration: Number(workout.duration),
    date: new Date(workout.created_at).toLocaleDateString(),
  };
}

function Dashboard() {
  const { token } = useAuth();

  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  // Fetch existing workouts when Dashboard loads.
  useEffect(() => {
    async function fetchWorkouts() {
      try {
        if (!token) {
          throw new Error("Please log in first.");
        }

        const response = await apiRequest<WorkoutsResponse>(
          "/workouts",
          { method: "GET" },
          token
        );

        setWorkouts(response.data.map(toWorkout));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load workouts."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchWorkouts();
  }, [token]);

  // Create a workout through the backend.
  async function handleAddWorkout(newWorkout: NewWorkout): Promise<void> {
    if (!token) {
      throw new Error("Please log in first.");
    }

    setActionError("");
    setIsAdding(true);

    try {
      const response = await apiRequest<CreateWorkoutResponse>(
        "/workouts",
        {
          method: "POST",
          body: JSON.stringify(newWorkout),
        },
        token
      );

      // Add the actual record returned by the database.
      const savedWorkout = toWorkout(response.data);

      setWorkouts((previous) => [savedWorkout, ...previous]);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to add workout.";

      setActionError(message);
      throw err;
    } finally {
      setIsAdding(false);
    }
  }

  // Delete a workout through the backend.
  async function handleDeleteWorkout(id: number) {
    if (!token) {
      setActionError("Please log in first.");
      return;
    }

    setActionError("");
    setDeletingId(id);

    try {
      await apiRequest<DeleteWorkoutResponse>(
        `/workouts/${id}`,
        { method: "DELETE" },
        token
      );

      // Remove it from the UI only after server success.
      setWorkouts((previous) =>
        previous.filter((workout) => workout.id !== id)
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Failed to delete workout."
      );
    } finally {
      setDeletingId(null);
    }
  }

  //Update workout through the database
  async function handleUpdateWorkout(
    id: number,
    updatedWorkout: NewWorkout
  ): Promise<void> {
    if (!token) {
      throw new Error("Please log in first.");
    }

    setActionError("");
    setUpdatingId(id);

    try {
      const response = await apiRequest<UpdateWorkoutResponse>(
        `/workouts/${id}`,
        {
          method: "PUT",
          body: JSON.stringify(updatedWorkout),
        },
        token
      );

      const savedWorkout = toWorkout(response.data);

      setWorkouts((previous) =>
        previous.map((workout) =>
          workout.id === id ? savedWorkout : workout
        )
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to update workout.";

      setActionError(message);
      throw err;
    } finally {
      setUpdatingId(null);
    }
  }

  const totalMinutes = workouts.reduce(
    (total, workout) => total + workout.duration,
    0
  );

  if (loading) {
    return <main className="dashboard">Loading workouts...</main>;
  }

  if (error) {
    return (
      <main className="dashboard">
        <h2>Unable to load workouts</h2>
        <p>{error}</p>
      </main>
    );
  }

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Dashboard</h1>
          <p className="subtitle">
            Track your progress and stay consistent.
          </p>
        </div>

        <div className="user-avatar">R</div>
      </header>

      {actionError && (
        <p className="auth-error" role="alert">
          {actionError}
        </p>
      )}

      <section className="stats-grid">
        <StatCard
          title="Total Workouts"
          value={String(workouts.length)}
          description="Your recorded sessions"
          icon="🏋️"
        />

        <StatCard
          title="Active Minutes"
          value={String(totalMinutes)}
          description="Total training duration"
          icon="⏱️"
        />

        <StatCard
          title="Workout Types"
          value={String(new Set(workouts.map((w) => w.type)).size)}
          description="Different activities"
          icon="🔥"
        />
      </section>

      <section className="recent-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">YOUR ACTIVITY</p>
            <h2>Recent Workouts</h2>
          </div>

          <span className="workout-count">
            {workouts.length} sessions
          </span>
        </div>

        <div className="workout-list">
          {workouts.length === 0 ? (
            <p className="empty-message">
              No workouts found. Add your first workout.
            </p>
          ) : (
            workouts.map((workout) => (
              <WorkoutCard
                key={workout.id}
                workout={workout}
                onDelete={handleDeleteWorkout}
                isDeleting={deletingId === workout.id}
                onUpdate={handleUpdateWorkout}
                isUpdating={updatingId === workout.id}
              />
            ))
          )}
        </div>
      </section>

      <section className="add-workout-section">
        <WorkoutForm
          onAddWorkout={handleAddWorkout}
          isAdding={isAdding}
        />
      </section>
    </main>
  );
}

export default Dashboard;
