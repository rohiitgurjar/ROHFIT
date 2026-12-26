import { useSyncExternalStore } from "react";
import { getTheme, subscribeTheme, changeTheme } from "../services/theme";

export default function ThemeToggle() {
  const light = useSyncExternalStore(subscribeTheme, getTheme) === "light";
  return <button className="theme-toggle" type="button" onClick={() => changeTheme(light ? "dark" : "light")} aria-label={light ? "Switch to dark mode" : "Switch to light mode"} title={light ? "Dark mode" : "Light mode"}>
    <span aria-hidden="true">{light ? "☾" : "☀"}</span>
    <span className="theme-toggle-label">{light ? "Dark mode" : "Light mode"}</span>
  </button>;
}
