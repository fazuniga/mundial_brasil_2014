import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { SiteHeader } from "@/components/site-header";
import { getViewer } from "@/lib/supabase/viewer";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const viewer = await getViewer();

  return (
    <>
      <SiteHeader
        userEmail={viewer?.email ?? undefined}
        isAdmin={viewer?.isAdmin ?? false}
      />
      {children}
      <MobileBottomNav isAdmin={viewer?.isAdmin ?? false} />
    </>
  );
}
