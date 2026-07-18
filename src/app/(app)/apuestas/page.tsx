import { ApuestasLoginPrompt } from "@/components/predictions/apuestas-login-prompt";
import { getViewer } from "@/lib/supabase/viewer";

export const dynamic = "force-dynamic";

const mainClassName =
  "mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-24 md:pb-8";

export default async function ApuestasPage() {
  const viewer = await getViewer();
  if (!viewer) {
    return (
      <main id="main-content" className={mainClassName}>
        <ApuestasLoginPrompt />
      </main>
    );
  }

  // Dynamic import keeps PredictionsClient's client chunks out of the guest
  // client-reference graph; guests never download the predictions bundle.
  const { AuthenticatedApuestas } = await import("./authenticated-apuestas");

  return (
    <main id="main-content" className={mainClassName}>
      <AuthenticatedApuestas viewerId={viewer.id} />
    </main>
  );
}
