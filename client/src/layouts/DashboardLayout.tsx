import { Suspense, useEffect } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import Brand from "../components/Brand";
import ThemeToggle from "../components/ThemeToggle";

const navigation = [
  { path: "/dashboard", label: "Dashboard", icon: "▦" },
  { path: "/workouts", label: "Workouts", icon: "↗" },
  { path: "/nutrition", label: "Nutrition", icon: "◷" },
  { path: "/progress", label: "Progress", icon: "▥" },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) window.scrollTo({ top: 0, behavior: "instant" }); }, [pathname, hash]);
  function handleLogout() { logout(); navigate("/login", { replace: true }); }

  return <div className="app-layout">
    <a href="#main-content" className="skip-link">Skip to content</a>
    <aside className="sidebar">
      <div className="sidebar-top">
        <Brand />
        <div className="mobile-theme"><ThemeToggle /></div>
      </div>
      <nav className="navigation" aria-label="Main navigation">
        {navigation.map(item => <NavLink key={item.path} to={item.path} className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}>
          <span className="nav-symbol" aria-hidden="true">{item.icon}</span><span>{item.label}</span>
        </NavLink>)}
      </nav>
      <div className="sidebar-footer">
        <div className="desktop-theme"><ThemeToggle /></div>
        <div className="sidebar-user">
          <div className="user-avatar" aria-hidden="true">{user?.name.trim().slice(0,1).toUpperCase() || "R"}</div>
          <div className="sidebar-user-copy"><strong>{user?.name || "Account"}</strong><small>{user?.email}</small></div>
        </div>
        <button type="button" className="logout-button" onClick={handleLogout}>Log out</button>
      </div>
    </aside>
    <div className="main-content" id="main-content" tabIndex={-1}><Suspense fallback={<div className="route-state" role="status">Loading page…</div>}><Outlet /></Suspense></div>
  </div>;
}
