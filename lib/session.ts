import crypto from "crypto";

// Sesión del alumno sin cookies: el servidor firma {correo, caducidad} y el navegador
// guarda el token y lo envía en "Authorization: Bearer ...". Sin la clave no se puede falsificar.
const DURACION_MS = 60 * 24 * 60 * 60_000;

/** Clave propia para cada uso, derivada de la clave secreta del servidor. */
export function claveDerivada(uso: string): string {
  const base = process.env.SUPABASE_SECRET_KEY;
  if (!base) throw new Error("Falta SUPABASE_SECRET_KEY para firmar.");
  return crypto.createHmac("sha256", base).update(uso).digest("hex");
}

function clave(): string {
  return process.env.SESSION_SECRET || claveDerivada("pf-session-v1");
}

function firmar(data: string): string {
  return crypto.createHmac("sha256", clave()).update(data).digest("base64url");
}

export function crearToken(email: string): string {
  const data = Buffer.from(JSON.stringify({ e: email.toLowerCase(), x: Date.now() + DURACION_MS })).toString("base64url");
  return `${data}.${firmar(data)}`;
}

export function emailDeToken(token: string | null | undefined): string | null {
  if (!token) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(firmar(data));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(data, "base64url").toString());
    if (typeof p.e !== "string" || typeof p.x !== "number" || p.x < Date.now()) return null;
    return p.e;
  } catch {
    return null;
  }
}

/** Correo del alumno que hace la petición, o null si no trae una sesión válida. */
export function emailDeSesion(req: Request): string | null {
  const h = req.headers.get("authorization") ?? "";
  return emailDeToken(h.startsWith("Bearer ") ? h.slice(7) : null);
}

export const NO_SESION = () =>
  Response.json({ error: "Tu sesión caducó. Vuelve a iniciar sesión.", sesion: false }, { status: 401 });
