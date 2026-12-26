type Theme = "dark" | "light";
const themeEvent = "rohfit-theme-change";

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

export function initializeTheme() {
  let theme: Theme = "dark";
  try { if (localStorage.getItem("rohfit-theme") === "light") theme = "light"; } catch { /* Storage may be disabled. */ }
  document.documentElement.dataset.theme = theme;
}

export function subscribeTheme(notify: () => void) {
  window.addEventListener(themeEvent, notify);
  return () => window.removeEventListener(themeEvent, notify);
}

export function changeTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("rohfit-theme", theme); } catch { /* Keep the current page usable. */ }
  window.dispatchEvent(new Event(themeEvent));
}
