import type { ReactNode } from "react";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";


type DashboardLayoutProps = {
  children: ReactNode;
};

function DashboardLayout({ children }: DashboardLayoutProps) {
    const { logout } = useAuth();
    const navigate = useNavigate();

    function handleLogout() {
        logout();
        navigate("/login", { replace: true });
    }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">R</span>
          <span>RohFit</span>
        </div>

        <p className="nav-label">MENU</p>

        <nav className="navigation">
          <a className="nav-link active" href="#">
            <span>▦</span> Dashboard
          </a>

          <a className="nav-link" href="#">
            <span>🏋️</span> Workouts
          </a>

          <a className="nav-link" href="#">
            <span>📊</span> Progress
          </a>

          <a className="nav-link" href="#">
            <span>👤</span> Profile
          </a>
        </nav>

        <div className="sidebar-footer">
            <span className="status-dot" />
            <span className="tagline">Your fitness journey starts here</span>

            <button
                type="button"
                className="logout-button"
                onClick={handleLogout}
            >
                Log out
            </button>
        </div>
      </aside>

      <div className="main-content">
        {children}
      </div>
    </div>
  );
}

export default DashboardLayout;