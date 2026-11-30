import Link from "next/link";
import { signOutAction } from "@/server/actions/auth";

export function AppHeader({ userName }: { userName: string }) {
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
          <span>Ajo Ledger</span>
        </Link>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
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
