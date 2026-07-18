export function replaceClientUrl(url: string): void {
  if (typeof window === "undefined") return;

  window.history.replaceState(window.history.state, "", url);
}
