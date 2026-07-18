export type AppSection =
  | "partidos"
  | "apuestas"
  | "estadisticas"
  | "clasificacion"
  | "perfil"
  | "admin";

/**
 * Maps a pathname to the primary app nav section.
 * Aliases: /predictions → apuestas, /profile → perfil,
 * /resultados|/grupos → partidos. /admin is its own section;
 * SiteHeader remaps it to perfil for desktop highlight.
 */
export function appSectionFromPathname(pathname: string): AppSection {
  if (pathname.startsWith("/admin")) {
    return "admin";
  }
  if (pathname.startsWith("/apuestas") || pathname.startsWith("/predictions")) {
    return "apuestas";
  }
  if (pathname.startsWith("/estadisticas")) {
    return "estadisticas";
  }
  if (pathname.startsWith("/clasificacion")) {
    return "clasificacion";
  }
  if (pathname.startsWith("/perfil") || pathname.startsWith("/profile")) {
    return "perfil";
  }
  if (
    pathname.startsWith("/partidos") ||
    pathname.startsWith("/resultados") ||
    pathname.startsWith("/grupos")
  ) {
    return "partidos";
  }
  return "partidos";
}
