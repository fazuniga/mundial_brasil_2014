import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    "/",
    "/admin/:path*",
    "/apuestas/:path*",
    "/clasificacion/:path*",
    "/estadisticas/:path*",
    "/grupos/:path*",
    "/partidos/:path*",
    "/perfil/:path*",
    "/predictions/:path*",
    "/profile/:path*",
    "/resultados/:path*",
  ],
};
