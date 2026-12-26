const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api").replace(/\/$/, "");

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  token?: string
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers, cache: "no-store" });

  if (response.status === 401 && token && sessionStorage.getItem("token") === token) {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    window.location.replace("/login");
    throw new Error("Session expired. Please log in again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const firstError = data?.errors?.[0]?.message;
    throw new Error(typeof firstError === "string" ? firstError :
      typeof data?.message === "string" ? data.message : `Request failed: ${response.status}`);
  }
  if (data === null) throw new Error("Unexpected server response. Please try again.");
  return data as T;
}
