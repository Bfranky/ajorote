import Link from "next/link";
import { notFound } from "next/navigation";
import { GroupNav } from "@/components/GroupNav";
import { Money } from "@/components/Money";
import { StatusPill } from "@/components/StatusPill";
import { formatDateTime, formatMonthLabel, formatShortDate } from "@/lib/dates";
import {
  confirmPaymentAction,
  confirmPayoutAction,
  markLateAction,
} from "@/server/actions/payments";
import { requireUser } from "@/server/auth";
import { describeLedgerEvent } from "@/server/services/ledger";
import { getGroupOverview } from "@/server/store";

export default async function GroupOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const overview = await getGroupOverview(id, user);
  if (!overview) notFound();

  const { group, membership, members, cycles, contributions, ledgerEvents } =
    overview;
  const isAdmin = membership.role === "admin";

  // Find current active cycle (first non-paid cycle, or last cycle if completed)
  const currentCycle =
    cycles.find((c) => c.payoutStatus !== "paid") ??
    cycles[cycles.length - 1] ??
    null;

  const currentContribs = currentCycle
    ? contributions.filter((c) => c.cycleId === currentCycle.id)
    : [];

  const paidCount = currentContribs.filter((c) => c.status === "paid").length;
  const allPaid =
    currentContribs.length > 0 && paidCount === currentContribs.length;

  const payoutMember = currentCycle
    ? members.find((m) => m.id === currentCycle.payoutMemberId)
    : null;

  return (
    <div className="container-app container-wide">
      <div style={{ marginBottom: "16px" }}>
        <Link
          href="/groups"
          className="btn btn-quiet"
          style={{ paddingLeft: 0, minHeight: "36px", fontSize: "14px" }}
        >
          ← My groups
        </Link>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            marginTop: "4px",
          }}
        >
          <h1 style={{ fontSize: "30px" }}>{group.name}</h1>
          <StatusPill status={group.status} />
        </div>
        <div style={{ marginTop: "6px", color: "var(--text-soft)" }}>
          Monthly contribution:{" "}
          <Money kobo={group.amountKobo} size="sm" /> · {group.size} members
        </div>
      </div>

      <GroupNav groupId={group.id} active="overview" />

      {group.status === "draft" ? (
        <div
          style={{
            padding: "24px 20px",
            borderRadius: "var(--r-control)",
            border: "1px solid var(--line)",
            background: "#ffffff",
            maxWidth: "560px",
          }}
        >
          <h2 style={{ fontSize: "22px", marginBottom: "8px" }}>
            Group setup in progress
          </h2>
          <p style={{ margin: "0 0 20px", color: "var(--text-soft)" }}>
            {members.length} of {group.size} members added.{" "}
            {members.length < group.size
              ? "Add the remaining members, then run the draw."
              : "All members are in. Run the draw to set the payout order."}
          </p>
          <Link href={`/groups/${group.id}/members`} className="btn btn-primary">
            {members.length < group.size ? "Add members" : "Run draw"}
          </Link>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gap: "24px",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            alignItems: "start",
          }}
        >
          {/* Main column: current cycle & payments */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {currentCycle && (
              <section
                style={{
                  padding: "20px",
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
                    gap: "8px",
                    marginBottom: "10px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "13px",
                      fontWeight: 600,
                      color: "var(--text-soft)",
                    }}
                  >
                    Month {currentCycle.cycleNo} of {group.size} ·{" "}
                    {formatMonthLabel(currentCycle.dueDate)}
                  </span>
                  <StatusPill
                    status={currentCycle.payoutStatus}
                    label={
                      currentCycle.payoutStatus === "paid"
                        ? "Paid out"
                        : currentCycle.payoutStatus === "due"
                          ? "Collecting"
                          : "Waiting"
                    }
                  />
                </div>

                <div style={{ marginBottom: "6px", color: "var(--text-soft)" }}>
                  Collects this month
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    justifyContent: "space-between",
                    gap: "12px",
                    flexWrap: "wrap",
                  }}
                >
                  <span
                    style={{
                      fontSize: "22px",
                      fontWeight: 600,
                      color: "var(--primary)",
                    }}
                  >
                    {payoutMember?.fullName ?? "—"}
                  </span>
                  <Money
                    kobo={group.amountKobo * group.size}
                    accent
                    size="md"
                  />
                </div>

                <div
                  style={{
                    marginTop: "14px",
                    paddingTop: "14px",
                    borderTop: "1px solid var(--line)",
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "13px",
                    color: "var(--text-soft)",
                  }}
                >
                  <span>
                    Paid: {paidCount} of {currentContribs.length}
                  </span>
                  <span>Due {formatShortDate(currentCycle.dueDate)}</span>
                </div>

                {isAdmin &&
                  allPaid &&
                  currentCycle.payoutStatus !== "paid" && (
                    <form
                      action={confirmPayoutAction}
                      style={{ marginTop: "16px" }}
                    >
                      <input type="hidden" name="groupId" value={group.id} />
                      <input
                        type="hidden"
                        name="cycleId"
                        value={currentCycle.id}
                      />
                      <button type="submit" className="btn btn-primary">
                        Confirm payout to {payoutMember?.fullName}
                      </button>
                    </form>
                  )}
              </section>
            )}

            <section>
              <h2 style={{ fontSize: "17px", marginBottom: "12px" }}>
                Member payments
              </h2>
              <div
                style={{
                  borderRadius: "var(--r-control)",
                  border: "1px solid var(--line)",
                  background: "#ffffff",
                  overflow: "hidden",
                }}
              >
                {currentContribs.map((contrib, idx) => {
                  const member = members.find((m) => m.id === contrib.memberId);
                  return (
                    <div
                      key={contrib.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "12px",
                        padding: "14px 16px",
                        borderTop: idx > 0 ? "1px solid var(--line)" : "none",
                        flexWrap: "wrap",
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, color: "var(--text)" }}>
                          {member?.fullName ?? "Member"}
                        </div>
                        <div
                          style={{ fontSize: "13px", color: "var(--text-soft)" }}
                        >
                          Position #{member?.position ?? "—"} ·{" "}
                          {member?.phone ?? ""}
                        </div>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                        }}
                      >
                        <StatusPill status={contrib.status} />

                        {isAdmin && contrib.status !== "paid" && (
                          <div style={{ display: "flex", gap: "8px" }}>
                            <form action={confirmPaymentAction}>
                              <input
                                type="hidden"
                                name="groupId"
                                value={group.id}
                              />
                              <input
                                type="hidden"
                                name="contributionId"
                                value={contrib.id}
                              />
                              <button
                                type="submit"
                                className="btn btn-secondary"
                                style={{
                                  minHeight: "48px",
                                  minWidth: "auto",
                                  padding: "0 14px",
                                  fontSize: "14px",
                                }}
                              >
                                Confirm payment
                              </button>
                            </form>

                            {contrib.status === "pending" && (
                              <form action={markLateAction}>
                                <input
                                  type="hidden"
                                  name="groupId"
                                  value={group.id}
                                />
                                <input
                                  type="hidden"
                                  name="contributionId"
                                  value={contrib.id}
                                />
                                <button
                                  type="submit"
                                  className="btn btn-quiet"
                                  style={{ fontSize: "13px" }}
                                >
                                  Mark late
                                </button>
                              </form>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Side column on wider screens: upcoming schedule & recent history */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <section>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "10px",
                }}
              >
                <h2 style={{ fontSize: "17px" }}>Payout order</h2>
                <Link
                  href={`/groups/${group.id}/schedule`}
                  style={{
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "var(--primary)",
                  }}
                >
                  Full schedule →
                </Link>
              </div>
              <div
                style={{
                  borderRadius: "var(--r-control)",
                  border: "1px solid var(--line)",
                  background: "#ffffff",
                  overflow: "hidden",
                }}
              >
                {cycles.slice(0, 4).map((cycle, idx) => {
                  const recipient = members.find(
                    (m) => m.id === cycle.payoutMemberId
                  );
                  return (
                    <div
                      key={cycle.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "12px",
                        padding: "12px 16px",
                        borderTop: idx > 0 ? "1px solid var(--line)" : "none",
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "14px" }}>
                          Month {cycle.cycleNo}: {recipient?.fullName ?? "—"}
                        </div>
                        <div
                          style={{ fontSize: "13px", color: "var(--text-soft)" }}
                        >
                          {formatMonthLabel(cycle.dueDate)}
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
                              ? "Next"
                              : "Waiting"
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </section>

            <section>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "10px",
                }}
              >
                <h2 style={{ fontSize: "17px" }}>Recent history</h2>
                <Link
                  href={`/groups/${group.id}/history`}
                  style={{
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "var(--primary)",
                  }}
                >
                  All activity →
                </Link>
              </div>
              <div
                style={{
                  borderRadius: "var(--r-control)",
                  border: "1px solid var(--line)",
                  background: "#ffffff",
                  overflow: "hidden",
                }}
              >
                {ledgerEvents.slice(0, 4).map((event, idx) => (
                  <div
                    key={event.id}
                    style={{
                      padding: "12px 16px",
                      borderTop: idx > 0 ? "1px solid var(--line)" : "none",
                    }}
                  >
                    <div style={{ fontSize: "14px", color: "var(--text)" }}>
                      {describeLedgerEvent(event)}
                    </div>
                    <div
                      style={{
                        marginTop: "2px",
                        fontSize: "12px",
                        color: "var(--text-soft)",
                      }}
                    >
                      {formatDateTime(event.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
