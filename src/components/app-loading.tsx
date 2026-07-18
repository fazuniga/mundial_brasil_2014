export function AppLoading() {
  return (
    <main
      id="main-content"
      className="mx-auto flex w-full max-w-7xl flex-col gap-section-gap px-gutter-md py-24 md:pb-8"
      aria-busy="true"
    >
      <p className="sr-only" role="status" aria-live="polite">
        Cargando…
      </p>
      <header className="space-y-2" aria-hidden="true">
        <div className="h-3 w-28 animate-pulse rounded bg-surface-container-high" />
        <div className="h-8 w-52 max-w-full animate-pulse rounded bg-surface-container-high" />
        <div className="h-4 w-full max-w-2xl animate-pulse rounded bg-surface-container-high" />
      </header>
      <div
        className="light-surface-panel min-h-64 animate-pulse rounded-xl border border-outline-variant/40 bg-surface-container-high/50"
        aria-hidden="true"
      />
    </main>
  );
}
