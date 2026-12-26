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
                <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line-strong)", color: "var(--text)", borderRadius: 10 }} itemStyle={{ color: "var(--text)" }} />
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="var(--accent-text)"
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
                <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line-strong)", color: "var(--text)", borderRadius: 10 }} itemStyle={{ color: "var(--text)" }} />
                <Bar
                  dataKey="waterMl"
                  name="Water (ml)"
                  fill="var(--accent-text)"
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
                <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line-strong)", color: "var(--text)", borderRadius: 10 }} itemStyle={{ color: "var(--text)" }} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="calories"
                  stroke="var(--accent-text)"
                  name="Calories"
                />
                <Line
                  type="monotone"
                  dataKey="protein"
                  stroke="var(--chart-secondary)"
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
                <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line-strong)", color: "var(--text)", borderRadius: 10 }} itemStyle={{ color: "var(--text)" }} />
                <Legend />
                <Bar
                  dataKey="workoutCount"
                  name="Workouts"
                  fill="var(--accent-text)"
                />
                <Bar
                  dataKey="totalDuration"
                  name="Minutes"
                  fill="var(--chart-secondary)"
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
