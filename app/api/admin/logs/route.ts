import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { checkAdmin } from "@/lib/admin-auth";

function checkAuth(req: NextRequest): boolean {
  return checkAdmin(req);
}

export async function GET(req: NextRequest) {
  if (!checkAuth(req)) {
    return Response.json({ error: "No autorizado." }, { status: 401 });
  }

  const { data: logs, error } = await supabaseAdmin
    .from("activity_logs")
    .select("id, user_email, user_name, action, created_at")
    .not("user_name", "in", "(VISITA,FORM_ORACION,FORM_OTRO,FORM_CONTACTO,FORM_SOPORTE,LOGIN_FALLIDO,RESET_FALLIDO)")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return Response.json({ error: "Error al obtener logs.", detail: error.message }, { status: 500 });
  }

  return Response.json({ logs });
}
