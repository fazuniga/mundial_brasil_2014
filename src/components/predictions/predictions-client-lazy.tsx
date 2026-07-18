"use client";

import dynamic from "next/dynamic";

// Server components cannot code-split client components with a plain dynamic
// import (see Next lazy-loading guide), so this client boundary uses
// next/dynamic to keep the heavy predictions bundle out of the guest
// /apuestas page entry; it loads only when authenticated content renders.
export const PredictionsClientLazy = dynamic(
  () =>
    import("@/components/predictions/predictions-client").then(
      (mod) => mod.PredictionsClient,
    ),
  {
    loading: () => (
      <p className="font-geist text-sm text-on-surface-variant">
        Cargando partidos…
      </p>
    ),
  },
);
