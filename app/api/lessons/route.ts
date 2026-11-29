import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { emailDeSesion, NO_SESION } from "@/lib/session";
import { VIMEO_MEDITACIONES, VIMEO_ESCUELA, VIMEO_CLASE_INDIVIDUAL } from "@/lib/videos";

// Números de Vimeo de las clases que este alumno puede ver (misma regla que el panel:
// escuela y clases ven todo; clase_individual solo lo comprado; el resto, meditaciones)
export async function GET(req: NextRequest) {
  const email = emailDeSesion(req);
  if (!email) return NO_SESION();

  const { data: user } = await supabaseAdmin
    .from("users")
    .select("plan, activated")
    .eq("email", email)
    .maybeSingle();

  if (!user?.activated) return Response.json({ vimeo: {} });

  let vimeo: Record<number, string>;
  if (user.plan === "escuela" || user.plan === "clases") {
    vimeo = VIMEO_ESCUELA;
  } else if (user.plan === "clase_individual") {
    const { data } = await supabaseAdmin.from("class_purchases").select("video_id").eq("user_email", email);
    vimeo = Object.fromEntries(
      (data ?? [])
        .map((r: { video_id: number }) => [r.video_id, VIMEO_CLASE_INDIVIDUAL[r.video_id]])
        .filter(([, v]) => v)
    );
  } else {
    vimeo = VIMEO_MEDITACIONES;
  }

  return Response.json({ vimeo }, { headers: { "Cache-Control": "no-store" } });
}
