import Link from "next/link";
import { Money } from "@/components/Money";
import { StatusPill } from "@/components/StatusPill";
import { requireUser } from "@/server/auth";
import { listGroupsForUser } from "@/server/store";

export default async function GroupsPage() {
  const user = await requireUser();
  const items = listGroupsForUser(user);

  return (
    <div className="container-app">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          marginBottom: "24px",
        }}
      >
        <h1 style={{ fontSize: "30px" }}>My groups</h1>
      </div>

      {items.length === 0 ? (
        <div
          style={{
            padding: "28px 20px",
            borderRadius: "var(--r-control)",
            border: "1px solid var(--line)",
            background: "#ffffff",
          }}
        >
          <p style={{ margin: "0 0 20px", color: "var(--text-soft)" }}>
            No groups yet. Create the first group.
          </p>
          <Link href="/groups/new" className="btn btn-primary">
            Create group
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {items.map(({ group, role, memberCount }) => (
            <Link
              key={group.id}
              href={`/groups/${group.id}`}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                padding: "18px",
                borderRadius: "var(--r-control)",
                border: "1px solid var(--line)",
                background: "#ffffff",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                }}
              >
                <span
                  style={{
                    fontSize: "17px",
                    fontWeight: 600,
                    color: "var(--primary)",
                  }}
                >
                  {group.name}
                </span>
                <StatusPill status={group.status} />
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "space-between",
                  gap: "12px",
                }}
              >
                <Money kobo={group.amountKobo} size="sm" />
                <span style={{ fontSize: "13px", color: "var(--text-soft)" }}>
                  {memberCount} / {group.size} members ·{" "}
                  {role === "admin" ? "Admin" : "Member"}
                </span>
              </div>
            </Link>
          ))}

          <div style={{ marginTop: "12px" }}>
            <Link href="/groups/new" className="btn btn-primary">
              Create group
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
