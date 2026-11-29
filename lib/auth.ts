export type UserSession = {
  email: string;
  name: string;
  plan: "meditaciones" | "escuela" | "clases" | "mentoria" | "clase_individual" | null;
  accessCode: string;
  activated: boolean;
  /** Token firmado por el servidor; sin él las rutas del alumno responden 401 */
  token?: string;
};

export function saveSession(session: UserSession) {
  if (typeof window === "undefined") return;
  localStorage.setItem("pf_session", JSON.stringify(session));
}

export function getSession(): UserSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("pf_session");
    const s = raw ? (JSON.parse(raw) as UserSession) : null;
    // Sesiones anteriores al token: hay que volver a iniciar sesión
    if (s && !s.token) {
      localStorage.removeItem("pf_session");
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

/** fetch que envía el token de sesión; si el servidor dice que caducó, cierra sesión y va a /login. */
export async function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = getSession()?.token;
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401 && typeof window !== "undefined") {
    clearSession();
    window.location.href = "/login";
  }
  return res;
}

export function clearSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("pf_session");
}

export const PLAN_LABELS: Record<string, string> = {
  meditaciones: "Meditación Profética",
  mentoria: "Mentoría Profética",
  escuela: "Escuela Avanzada de Profecía",
  clases: "Escuela de Profetas — Todas las Clases",
  clase_individual: "Clase Individual",
};
