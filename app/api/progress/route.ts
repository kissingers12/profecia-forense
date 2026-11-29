import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { emailDeSesion, NO_SESION } from "@/lib/session";

export async function GET(req: NextRequest) {
  const email = emailDeSesion(req);
  if (!email) return NO_SESION();

  const { data } = await supabaseAdmin
    .from("video_progress")
    .select("video_id")
    .eq("user_email", email.toLowerCase());

  return Response.json({ watchedIds: (data ?? []).map((r) => r.video_id) });
}

export async function POST(req: NextRequest) {
  const email = emailDeSesion(req);
  if (!email) return NO_SESION();
  const { videoId } = await req.json();
  if (typeof videoId !== "number") return Response.json({ error: "Datos incompletos." }, { status: 400 });

  const { data: user } = await supabaseAdmin
    .from("users")
    .select("activated, plan")
    .eq("email", email.toLowerCase())
    .maybeSingle();

  if (!user?.activated) return Response.json({ error: "No autorizado." }, { status: 403 });

  await supabaseAdmin.from("video_progress").upsert(
    { user_email: email.toLowerCase(), video_id: videoId, plan: user.plan },
    { onConflict: "user_email,video_id" }
  );

  return Response.json({ success: true });
}
