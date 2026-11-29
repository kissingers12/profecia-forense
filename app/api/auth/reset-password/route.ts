import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { supabaseAdmin } from "@/lib/supabase";
import { enviosRecientes, registrarEnvio, borrarFallos } from "@/lib/limite-envios";
import { allow, reset as resetLimit, clientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const { email, code, newPassword } = await req.json();
  if (!email || !code || !newPassword) {
    return Response.json({ error: "Datos incompletos." }, { status: 400 });
  }

  if (typeof newPassword !== "string" || newPassword.length < 6) {
    return Response.json({ error: "La contraseña debe tener al menos 6 caracteres." }, { status: 400 });
  }

  // El código es de 6 dígitos: sin este freno se podría adivinar probando
  // combinaciones hasta robar la cuenta.
  const DIA = 24 * 60 * 60_000;
  const cuenta = String(email).toLowerCase();
  const fallos = await enviosRecientes("RESET_FALLIDO", cuenta, DIA);
  if (fallos >= 5 || !allow("reset-cuenta", cuenta, 5, DIA) || !allow("reset-ip", clientIp(req), 20, DIA)) {
    return Response.json(
      { error: "Demasiados intentos con el código. Escríbenos y te ayudamos a recuperar tu cuenta." },
      { status: 429 }
    );
  }

  const { data: user } = await supabaseAdmin
    .from("users")
    .select("id, reset_token, reset_expires")
    .eq("email", email.toLowerCase())
    .maybeSingle();

  if (!user || !user.reset_token || user.reset_token !== String(code)) {
    await registrarEnvio("RESET_FALLIDO", cuenta, "código incorrecto");
    // Al quinto fallo el código deja de valer: hay que pedir uno nuevo
    if (user?.reset_token && fallos + 1 >= 5) {
      await supabaseAdmin.from("users").update({ reset_token: null, reset_expires: null }).eq("id", user.id);
    }
    return Response.json({ error: "Código incorrecto." }, { status: 400 });
  }

  if (!user.reset_expires || new Date(user.reset_expires) < new Date()) {
    return Response.json({ error: "El código expiró. Solicita uno nuevo." }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);

  await supabaseAdmin
    .from("users")
    .update({ password_hash: passwordHash, reset_token: null, reset_expires: null })
    .eq("id", user.id);

  // Cambió la contraseña demostrando que controla su correo: se le levantan
  // los bloqueos para que pueda entrar aunque hubiera fallado muchas veces
  resetLimit("reset-cuenta", cuenta);
  resetLimit("login-cuenta", cuenta);
  await borrarFallos("RESET_FALLIDO", cuenta);
  await borrarFallos("LOGIN_FALLIDO", cuenta);

  return Response.json({ success: true });
}
