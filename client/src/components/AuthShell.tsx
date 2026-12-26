import type { ReactNode } from "react";
import Brand from "./Brand";
import ThemeToggle from "./ThemeToggle";

export default function AuthShell({ children }: { children: ReactNode }) {
  return <main className="auth-page">
    <section className="auth-intro">
      <Brand />
      <div className="auth-intro-copy">
        <h2>Build consistency.<br/><span>See your progress.</span></h2>
        <p>Track your workouts, meals, health logs and fitness goals in one place.</p>
        <div className="auth-module-list">
          <div><span aria-hidden="true">↗</span> Training history</div>
          <div><span aria-hidden="true">◷</span> Daily nutrition</div>
          <div><span aria-hidden="true">▥</span> Health trends</div>
        </div>
      </div>
      <div className="auth-intro-footer">RohFit · Personal fitness tracker</div>
    </section>
    <section className="auth-form-panel">
      <div className="auth-panel-top"><div className="auth-mobile-brand"><Brand /></div><ThemeToggle /></div>
      {children}
    </section>
  </main>;
}
