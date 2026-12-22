import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

import type { AnalyticsData } from "../types/analytics";

type AnalyticsChartsProps = {
  data: AnalyticsData;
};

function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function AnalyticsCharts({ data }: AnalyticsChartsProps) {
  return (
    <section className="analytics-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">PROGRESS</p>
          <h2>Analytics</h2>
        </div>

        <span className="workout-count">Last 30 days</span>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3>Weight Trend</h3>

          {data.weight.length === 0 ? (
            <p className="empty-message">No weight records yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={data.weight}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatDate}
                />
                <YAxis />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="#a3e635"
                  strokeWidth={3}
                  dot
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="chart-card">
          <h3>Water Intake</h3>

          {data.water.length === 0 ? (
            <p className="empty-message">No water records yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data.water}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatDate}
                />
                <YAxis />
                <Tooltip />
                <Bar
                  dataKey="waterMl"
                  name="Water (ml)"
                  fill="#a3e635"
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="chart-card">
          <h3>Nutrition</h3>

          {data.nutrition.length === 0 ? (
            <p className="empty-message">No nutrition records yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={data.nutrition}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatDate}
                />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="calories"
                  stroke="#a3e635"
                  name="Calories"
                />
                <Line
                  type="monotone"
                  dataKey="protein"
                  stroke="#dce7df"
                  name="Protein"
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="chart-card">
          <h3>Workout Activity</h3>

          {data.workouts.length === 0 ? (
            <p className="empty-message">No workout records yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data.workouts}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatDate}
                />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="workoutCount"
                  name="Workouts"
                  fill="#a3e635"
                />
                <Bar
                  dataKey="totalDuration"
                  name="Minutes"
                  fill="#dce7df"
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </section>
  );
}

export default AnalyticsCharts;
