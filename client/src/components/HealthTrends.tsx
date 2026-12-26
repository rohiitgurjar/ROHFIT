import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { AnalyticsData } from "../types/analytics";
import { workoutDay } from "../types/workout";

function displayDate(day: string) {
  return new Date(day + "T00:00:00Z").toLocaleDateString("en-IN", { month: "short", day: "numeric", timeZone: "UTC" });
}

export default function HealthTrends({ data }: { data: AnalyticsData }) {
  const weights = new Map(data.weight.map(record => [record.date, record.weight]));
  const water = new Map(data.water.map(record => [record.date, record.waterMl]));
  const today = new Date(workoutDay() + "T00:00:00Z").getTime();
  const points = Array.from({ length: data.days }, (_, i) => {
    const date = new Date(today - (data.days - 1 - i) * 86400000).toISOString().slice(0, 10);
    return { date, weight: weights.get(date) ?? null, waterMl: water.get(date) ?? null };
  });
  return <div className="charts-grid health-trends">
    <div className="chart-card"><h3>Weight trend (kg)</h3>
      {!data.weight.length ? <p className="empty-message">No readings in this period.</p> :
        <ResponsiveContainer width="100%" height={240} minWidth={0}>
          <LineChart data={points}>
            <CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="date" tickFormatter={displayDate} minTickGap={20}/>
            <YAxis domain={["auto","auto"]} width={50}/><Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line-strong)", color: "var(--text)", borderRadius: 10 }} itemStyle={{ color: "var(--text)" }} labelFormatter={label => displayDate(String(label))}/>
            <Line type="linear" dataKey="weight" name="Weight (kg)" stroke="var(--accent-text)" strokeWidth={2} connectNulls dot={{r:3}} isAnimationActive={false}/>
          </LineChart>
        </ResponsiveContainer>}
    </div>
    <div className="chart-card"><h3>Water logged (ml)</h3>
      {!data.water.length ? <p className="empty-message">No water logs in this period.</p> :
        <ResponsiveContainer width="100%" height={240} minWidth={0}>
          <BarChart data={points}>
            <CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="date" tickFormatter={displayDate} minTickGap={20}/>
            <YAxis width={50}/><Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line-strong)", color: "var(--text)", borderRadius: 10 }} itemStyle={{ color: "var(--text)" }} labelFormatter={label => displayDate(String(label))}/>
            <Bar dataKey="waterMl" name="Water logged (ml)" fill="var(--accent-text)" isAnimationActive={false}/>
          </BarChart>
        </ResponsiveContainer>}
    </div>
  </div>;
}
