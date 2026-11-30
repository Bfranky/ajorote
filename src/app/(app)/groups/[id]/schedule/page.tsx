import Link from "next/link";
import { notFound } from "next/navigation";
import { GroupNav } from "@/components/GroupNav";
import { Money } from "@/components/Money";
import { StatusPill } from "@/components/StatusPill";
import { formatMonthLabel, formatShortDate } from "@/lib/dates";
import { requireUser } from "@/server/auth";
import { getGroupOverview } from "@/server/store";

export default async function GroupSchedulePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const overview = await getGroupOverview(id, user);
  if (!overview) notFound();

  const { group, members, cycles } = overview;
  const payoutTotal = group.amountKobo * group.size;

  return (
    <div className="container-app">
      <Link
        href={`/groups/${group.id}`}
        className="btn btn-quiet"
        style={{ paddingLeft: 0, minHeight: "36px", fontSize: "14px" }}
      >
        ← {group.name}
      </Link>
      <h1 style={{ fontSize: "30px", marginTop: "4px", marginBottom: "12px" }}>
        Schedule
      </h1>

      <GroupNav groupId={group.id} active="schedule" />

      {cycles.length === 0 ? (
        <div
          style={{
            padding: "24px 20px",
            borderRadius: "var(--r-control)",
            border: "1px solid var(--line)",
            background: "#ffffff",
          }}
        >
          <p style={{ margin: "0 0 16px", color: "var(--text-soft)" }}>
            The schedule is created after the draw runs.
          </p>
          <Link href={`/groups/${group.id}/members`} className="btn btn-secondary">
            Go to members
          </Link>
        </div>
      ) : (
        <div
          style={{
            borderRadius: "var(--r-control)",
            border: "1px solid var(--line)",
            background: "#ffffff",
            overflow: "hidden",
          }}
        >
          {cycles.map((cycle, idx) => {
            const recipient = members.find((m) => m.id === cycle.payoutMemberId);
            return (
              <div
                key={cycle.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  padding: "16px",
                  borderTop: idx > 0 ? "1px solid var(--line)" : "none",
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, color: "var(--primary)" }}>
                    Month {cycle.cycleNo} · {formatMonthLabel(cycle.dueDate)}
                  </div>
                  <div style={{ fontSize: "14px", color: "var(--text)" }}>
                    Collects: {recipient?.fullName ?? "—"}
                  </div>
                  <div style={{ fontSize: "13px", color: "var(--text-soft)" }}>
                    Due {formatShortDate(cycle.dueDate)} ·{" "}
                    <Money kobo={payoutTotal} size="sm" />
                  </div>
                </div>

                <StatusPill
                  status={
                    cycle.payoutStatus === "paid"
                      ? "paid"
                      : cycle.payoutStatus === "due"
                        ? "late"
                        : "pending"
                  }
                  label={
                    cycle.payoutStatus === "paid"
                      ? "Paid"
                      : cycle.payoutStatus === "due"
                        ? "Due"
                        : "Waiting"
                  }
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
