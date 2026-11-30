import { ReactNode } from "react";
import { AppHeader } from "@/components/AppHeader";
import { requireUser } from "@/server/auth";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <AppHeader userName={user.fullName} kycStatus={user.kycStatus} />
      <main style={{ flex: 1 }}>{children}</main>
    </div>
  );
}
