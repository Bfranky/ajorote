import { redirect } from "next/navigation";
import { SignInForm } from "@/components/SignInForm";
import { getCurrentUser } from "@/server/auth";

export default async function SignInPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/groups");
  }

  return (
    <main
      className="container-app"
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        paddingTop: "32px",
        paddingBottom: "32px",
      }}
    >
      <div style={{ marginBottom: "28px" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            marginBottom: "12px",
            fontSize: "15px",
            fontWeight: 600,
            color: "var(--primary)",
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: "10px",
              height: "10px",
              borderRadius: "3px",
              background: "var(--accent)",
            }}
          />
          <span>AjoRote</span>
        </div>
        <h1 style={{ fontSize: "30px" }}>Official Ajo Group Ledger</h1>
        <p style={{ margin: "8px 0 0", color: "var(--text-soft)" }}>
          Verified rotating savings with transparent contributions, payout schedules, and an immutable ledger.
        </p>
      </div>

      <SignInForm />
    </main>
  );
}
