import { lazy, Suspense, Component } from "react";
import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthProvider";
import { useAuth } from "./context/useAuth";
import ProtectedRoute from "./components/ProtectedRoutes";
import DashboardLayout from "./layouts/DashboardLayout";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Workouts = lazy(() => import("./pages/Workouts"));
const Nutrition = lazy(() => import("./pages/Nutrition"));
const Progress = lazy(() => import("./pages/Progress"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));

class PageErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <main className="route-state" role="alert">
      <h1>Unable to load this page</h1><p>Reload the app to retry.</p>
      <button className="add-workout-button" onClick={() => window.location.reload()}>Reload app</button>
    </main>;
    return this.props.children;
  }
}

function AppRoutes() {
  const { token, user } = useAuth();
  const signedIn = Boolean(token && user);
  return <Routes>
    <Route path="/" element={<Navigate to={signedIn ? "/dashboard" : "/login"} replace />} />
    <Route path="/login" element={signedIn ? <Navigate to="/dashboard" replace /> : <Login />} />
    <Route path="/register" element={signedIn ? <Navigate to="/dashboard" replace /> : <Register />} />
    <Route element={<ProtectedRoute />}>
      <Route element={<DashboardLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/workouts" element={<Workouts />} />
        <Route path="/nutrition" element={<Nutrition />} />
        <Route path="/progress" element={<Progress />} />
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}

export default function App() {
  return <BrowserRouter><AuthProvider><PageErrorBoundary>
    <Suspense fallback={<main className="route-state" role="status">Loading RohFit…</main>}><AppRoutes /></Suspense>
  </PageErrorBoundary></AuthProvider></BrowserRouter>;
}
