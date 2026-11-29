import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { emailDeSesion, NO_SESION } from "@/lib/session";

export async function GET(req: NextRequest) {
  const email = emailDeSesion(req);
  if (!email) return NO_SESION();

  const { data } = await supabaseAdmin
    .from("class_purchases")
    .select("video_id")
    .eq("user_email", email.toLowerCase());

  return Response.json(
    { purchasedIds: (data ?? []).map((r) => r.video_id) },
    { headers: { "Cache-Control": "no-store" } }
  );
}
