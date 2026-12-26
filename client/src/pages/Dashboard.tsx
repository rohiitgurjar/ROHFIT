import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StatCard from "../components/StatCard";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/useAuth";
import type { DashboardData, DashboardResponse } from "../types/dashboard";
import type { AnalyticsData } from "../types/analytics";

const AnalyticsCharts = lazy(() => import("../components/AnalyticsCharts"));

function Dashboard() {
  const { token, user } = useAuth();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [actionError, setActionError] = useState("");

  // Fetch dashboard
  useEffect(() => {
    let cancelled = false;
    async function fetchDashboard() {
      try {
        if (!token) {
          throw new Error("Please log in first.");
        }

        const response = await apiRequest<DashboardResponse>("/dashboard", { method: "GET" }, token);

        if (cancelled) return;
        setDashboardData(response.data);
      } catch (err) {
        if (cancelled) return;
        setActionError(
          err instanceof Error
            ? err.message
            : "Failed to load dashboard data."
        );
      } finally {
        if (!cancelled) setDashboardLoading(false);
      }
    }

    fetchDashboard();
    return () => { cancelled = true; };
  }, [token]);

  // Analytics
  useEffect(() => {
    let cancelled = false;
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

        if (cancelled) return;
        setAnalyticsData(response.data);
      } catch (err) {
        if (cancelled) return;
        setActionError(
          err instanceof Error
            ? err.message
            : "Failed to load analytics."
        );
      } finally {
        if (!cancelled) setAnalyticsLoading(false);
      }
    }

    fetchAnalytics();
    return () => { cancelled = true; };
  }, [token]);

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <p className="dashboard-date">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}</p>
          <h1>Dashboard</h1>
          <p className="subtitle">Welcome back, {user?.name.trim().split(/\s+/)[0] || "athlete"}.</p>
        </div>

        <div className="dashboard-quick-actions">
          <Link to="/nutrition#log-meal" className="secondary-button dashboard-log-link">Log meal</Link>
          <Link to="/workouts#log-workout" className="add-workout-button dashboard-log-link">+ Log workout</Link>
        </div>
      </header>

      {actionError && (
        <p className="auth-error" role="alert">
          {actionError}
        </p>
      )}

      {!dashboardLoading && !dashboardData ? <p className="empty-message">Dashboard totals unavailable. Reload to retry.</p> : <>
      <section className="dashboard-overview"><div className="section-heading"><h2>Today at a glance</h2></div><div className="stats-grid">
        <StatCard
          title="Calories"
          value={
            dashboardLoading
              ? "..."
              : `${Math.round(dashboardData?.today.calories ?? 0)} kcal`
          }
          description="Today's calories"
          icon="🔥"
        />

        <StatCard
          title="Protein"
          value={
            dashboardLoading
              ? "..."
              : `${Math.round(dashboardData?.today.protein ?? 0)} g`
          }
          description="Today's protein"
          icon="🥩"
        />

        <StatCard
          title="Water"
          value={
            dashboardLoading
              ? "..."
              : `${dashboardData?.today.waterMl ?? 0} ml`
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
              : `${Math.round(dashboardData?.today.carbs ?? 0)} g`
          }
          description="Today's carbohydrates"
          icon="🍚"
        />
      </div></section>

      <section className="dashboard-summary">
        <div className="summary-card">
          <p className="eyebrow">TODAY</p>
          <h2>Nutrition</h2>
          <Link to="/nutrition" className="history-link">Log meals</Link>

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
          <Link to="/progress" className="history-link">Log health &amp; goals</Link>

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
          <div className="summary-row">
            <span>Goals in current period</span>
            <strong>{dashboardData?.activeGoals.length ?? 0}</strong>
          </div>
        </div>
      </section>
      
      
      </>}
      {analyticsLoading ? (
          <section className="analytics-section">
            <p>Loading analytics...</p>
          </section>
        ) : analyticsData ? (
          <Suspense fallback={<p className="empty-message" role="status">Loading charts…</p>}><AnalyticsCharts data={analyticsData} /></Suspense>
        ) : null
      }

      <section className="recent-section">
        <div className="section-heading">
          <h2>Recent Workouts</h2>
          <Link className="history-link" to="/workouts">View history</Link>
        </div>
        {dashboardLoading ? <p>Loading workouts…</p> : !dashboardData ? (
          <p className="empty-message">Workout summary unavailable.</p>
        ) : dashboardData.recentWorkouts.length === 0 ? (
          <p className="empty-message">Log your first workout to see it here.</p>
        ) : (
          <div className="workout-list">
            {dashboardData.recentWorkouts.map(workout => (
              <Link key={workout.id} className="workout-card recent-workout-link" to={`/workouts?workout=${workout.id}`}>
                <div className="workout-info">
                  <div><h3>{workout.name}</h3><p>{workout.type}{workout.performedAt ? " · " + new Date(workout.performedAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }) : ""}</p></div>
                </div>
                <span className="workout-duration">{workout.duration} min ›</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
export default Dashboard;
