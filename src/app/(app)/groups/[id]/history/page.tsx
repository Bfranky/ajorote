import Link from "next/link";
import { notFound } from "next/navigation";
import { GroupNav } from "@/components/GroupNav";
import { formatDateTime } from "@/lib/dates";
import { requireUser } from "@/server/auth";
import { describeLedgerEvent } from "@/server/services/ledger";
import { getGroupOverview } from "@/server/store";

export default async function GroupHistoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const overview = await getGroupOverview(id, user);
  if (!overview) notFound();

  const { group, ledgerEvents } = overview;

  return (
    <div className="container-app">
      <Link
        href={`/groups/${group.id}`}
        className="btn btn-quiet"
        style={{ paddingLeft: 0, minHeight: "36px", fontSize: "14px" }}
      >
        ← {group.name}
      </Link>
      <h1 style={{ fontSize: "30px", marginTop: "4px", marginBottom: "6px" }}>
        History
      </h1>
      <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--text-soft)" }}>
        Every action is recorded in order and cannot be edited or deleted.
      </p>

      <GroupNav groupId={group.id} active="history" />

      {ledgerEvents.length === 0 ? (
        <p style={{ color: "var(--text-soft)" }}>No activity recorded yet.</p>
      ) : (
        <div
          style={{
            borderRadius: "var(--r-control)",
            border: "1px solid var(--line)",
            background: "#ffffff",
            overflow: "hidden",
          }}
        >
          {ledgerEvents.map((event, idx) => (
            <div
              key={event.id}
              style={{
                padding: "14px 16px",
                borderTop: idx > 0 ? "1px solid var(--line)" : "none",
              }}
            >
              <div style={{ fontSize: "15px", color: "var(--text)" }}>
                {describeLedgerEvent(event)}
              </div>
              <div
                style={{
                  marginTop: "4px",
                  fontSize: "13px",
                  color: "var(--text-soft)",
                }}
              >
                {formatDateTime(event.createdAt)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
