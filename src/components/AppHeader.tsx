import Link from "next/link";
import { signOutAction } from "@/server/actions/auth";
import { KycStatus } from "@/server/types";

export function AppHeader({
  userName,
  kycStatus,
}: {
  userName: string;
  kycStatus: KycStatus;
}) {
  const kycLabel =
    kycStatus === "verified"
      ? "Verified"
      : kycStatus === "pending"
        ? "KYC Pending"
        : "Verify ID";

  return (
    <header
      style={{
        borderBottom: "1px solid var(--line)",
        background: "var(--surface)",
      }}
    >
      <div
        className="container-app container-wide"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          paddingTop: "14px",
          paddingBottom: "14px",
        }}
      >
        <Link
          href="/groups"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "10px",
            minHeight: "48px",
            fontWeight: 600,
            fontSize: "17px",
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
        </Link>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Link
            href="/verify"
            style={{
              fontSize: "12px",
              fontWeight: 600,
              padding: "5px 10px",
              borderRadius: "999px",
              border: "1px solid var(--line)",
              background:
                kycStatus === "verified" ? "#E8F5EE" : "var(--surface-2)",
              color:
                kycStatus === "verified"
                  ? "var(--primary)"
                  : "var(--text-soft)",
            }}
          >
            {kycLabel}
          </Link>
          <span
            style={{
              fontSize: "13px",
              color: "var(--text-soft)",
            }}
          >
            {userName}
          </span>
          <form action={signOutAction}>
            <button type="submit" className="btn btn-quiet">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
