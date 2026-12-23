
import { useEffect, useState } from "react";

import StatCard from "../components/StatCard";
import WorkoutCard from "../components/WorkoutCard";
import WorkoutForm from "../components/WorkoutForm";

import { apiRequest } from "../services/api";
import { useAuth } from "../context/useAuth";

import type { Workout, NewWorkout } from "../types/workout";
import type { DashboardData } from "../types/dashboard";

// Analytics chart
import AnalyticsCharts from "../components/AnalyticsCharts";
import type { AnalyticsData } from "../types/analytics";

import WorkoutBuilder from "../components/WorkoutBuilder";

import WorkoutDetails from "../components/WorkoutDetails";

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

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);

  //Analytics
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  const [selectedWorkoutId, setSelectedWorkoutId] = useState<number | null>(null);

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

  // Fetch dashboard
  useEffect(() => {
    async function fetchDashboard() {
      try {
        if (!token) {
          throw new Error("Please log in first.");
        }

        const response = await apiRequest<{
          success: boolean;
          data: DashboardData;
        }>("/dashboard", { method: "GET" }, token);

        setDashboardData(response.data);
      } catch (err) {
        setActionError(
          err instanceof Error
            ? err.message
            : "Failed to load dashboard data."
        );
      } finally {
        setDashboardLoading(false);
      }
    }

    fetchDashboard();
  }, [token]);

  // Analytics
  useEffect(() => {
    async function fetchAnalytics() {
      try {
        if (!token) {
          throw new Error("Please log in first.");
        }

        const response = await apiRequest<{
          success: boolean;
          data: AnalyticsData;
        }>(
          "/analytics?days=30",
          { method: "GET" },
          token
        );

        setAnalyticsData(response.data);
      } catch (err) {
        setActionError(
          err instanceof Error
            ? err.message
            : "Failed to load analytics."
        );
      } finally {
        setAnalyticsLoading(false);
      }
    }

    fetchAnalytics();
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
          title="Calories"
          value={
            dashboardLoading
              ? "..."
              : `${Math.round(dashboardData?.today.calories ?? 0)}`
          }
          description="Today's calories"
          icon="🔥"
        />

        <StatCard
          title="Protein"
          value={
            dashboardLoading
              ? "..."
              : `${Math.round(dashboardData?.today.protein ?? 0)}g`
          }
          description="Today's protein"
          icon="🥩"
        />

        <StatCard
          title="Water"
          value={
            dashboardLoading
              ? "..."
              : `${dashboardData?.today.waterMl ?? 0}ml`
          }
          description="Today's water"
          icon="💧"
        />

        <StatCard
          title="Workouts"
          value={
            dashboardLoading
              ? "..."
              : String(dashboardData?.today.workouts ?? 0)
          }
          description="Today's sessions"
          icon="🏋️"
        />

        <StatCard
          title="Weight"
          value={
            dashboardLoading
              ? "..."
              : dashboardData?.latestWeight
                ? `${dashboardData.latestWeight} kg`
                : "—"
          }
          description="Latest recorded weight"
          icon="⚖️"
        />

        <StatCard
          title="Carbs"
          value={
            dashboardLoading
              ? "..."
              : `${Math.round(dashboardData?.today.carbs ?? 0)}g`
          }
          description="Today's carbohydrates"
          icon="🍚"
        />
      </section>

      <section className="dashboard-summary">
        <div className="summary-card">
          <p className="eyebrow">TODAY</p>
          <h2>Nutrition</h2>

          <div className="summary-row">
            <span>Calories</span>
            <strong>
              {Math.round(dashboardData?.today.calories ?? 0)} kcal
            </strong>
          </div>

          <div className="summary-row">
            <span>Protein</span>
            <strong>
              {Math.round(dashboardData?.today.protein ?? 0)} g
            </strong>
          </div>

          <div className="summary-row">
            <span>Carbs</span>
            <strong>
              {Math.round(dashboardData?.today.carbs ?? 0)} g
            </strong>
          </div>

          <div className="summary-row">
            <span>Fats</span>
            <strong>
              {Number(dashboardData?.today.fats ?? 0).toFixed(1)} g
            </strong>
          </div>
        </div>

        <div className="summary-card">
          <p className="eyebrow">HEALTH</p>
          <h2>Today's Progress</h2>

          <div className="summary-row">
            <span>Water</span>
            <strong>
              {dashboardData?.today.waterMl ?? 0} ml
            </strong>
          </div>

          <div className="summary-row">
            <span>Workouts</span>
            <strong>
              {dashboardData?.today.workouts ?? 0}
            </strong>
          </div>

          <div className="summary-row">
            <span>Latest weight</span>
            <strong>
              {dashboardData?.latestWeight
                ? `${dashboardData.latestWeight} kg`
                : "Not recorded"}
            </strong>
          </div>
        </div>
      </section>
      
      
      {analyticsLoading ? (
          <section className="analytics-section">
            <p>Loading analytics...</p>
          </section>
        ) : analyticsData ? (
          <AnalyticsCharts data={analyticsData} />
        ) : null
      }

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
                onClick={() => setSelectedWorkoutId(workout.id)}
              />
            ))
          )}
        </div>
      </section>

      {selectedWorkoutId !== null && (
        <WorkoutDetails
          workoutId={selectedWorkoutId}
          onClose={() => setSelectedWorkoutId(null)}
        />
      )}

      <section className="add-workout-section">
        <WorkoutBuilder
          onCreated={() => {
            window.location.reload();
          }}
        />
      </section>
    </main>
  );
}

export default Dashboard;
