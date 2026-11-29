import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { supabaseAdmin } from "@/lib/supabase";
import { crearToken } from "@/lib/session";
import { enviosRecientes, registrarEnvio, borrarFallos } from "@/lib/limite-envios";
import { allow, reset, clientIp } from "@/lib/rate-limit";

const DIA = 24 * 60 * 60_000;

export async function POST(req: NextRequest) {
  const { email, password } = await req.json();

  if (!email || !password) {
    return Response.json({ error: "Datos incompletos." }, { status: 400 });
  }

  // Freno anti fuerza bruta: por cuenta y por dispositivo, ventana de 24 h
  const ip = clientIp(req);
  const cuenta = String(email).toLowerCase();
  // Fallos por cuenta en base de datos: no se pierden al reiniciarse el servidor
  const fallos = await enviosRecientes("LOGIN_FALLIDO", cuenta, DIA);
  if (fallos >= 10 || !allow("login-cuenta", cuenta, 10, DIA) || !allow("login-ip", ip, 40, DIA)) {
    return Response.json(
      { error: "Demasiados intentos fallidos. Si olvidaste tu contraseña, usa «¿Olvidaste tu contraseña?» para recuperarla." },
      { status: 429 }
    );
  }

  const { data: user, error } = await supabaseAdmin
    .from("users")
    .select("id, email, name, plan, activated, password_hash")
    .eq("email", email.toLowerCase())
    .maybeSingle();

  if (error || !user) {
    return Response.json({ error: "Correo o contraseña incorrectos." }, { status: 401 });
  }

  const valid = await bcrypt.compare(String(password), user.password_hash);
  if (!valid) {
    await registrarEnvio("LOGIN_FALLIDO", cuenta, "contraseña incorrecta");
    return Response.json({ error: "Correo o contraseña incorrectos." }, { status: 401 });
  }

  // Entró bien: se limpia el contador de intentos de esa cuenta
  reset("login-cuenta", cuenta);
  if (fallos > 0) await borrarFallos("LOGIN_FALLIDO", cuenta);

  // Log login or course access depending on activation status
  supabaseAdmin.from("activity_logs").insert({
    user_email: user.email,
    user_name: user.name,
    action: user.activated ? "course_access" : "login",
  }).then(() => {});

  return Response.json({
    success: true,
    token: crearToken(user.email),
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      plan: user.plan,
      activated: user.activated,
    },
  });
}
