import { LedgerEventRecord } from "@/server/types";
import { formatNaira } from "@/lib/money";

export function describeLedgerEvent(event: LedgerEventRecord): string {
  const d = event.detail;
  switch (event.kind) {
    case "group_created":
      return `${event.actorName} created the group "${String(d.name ?? "")}" (${formatNaira(
        Number(d.amountKobo ?? 0)
      )} monthly, ${String(d.size ?? "")} members).`;
    case "member_added":
      return `${event.actorName} added ${String(d.memberName ?? "a member")} (${String(
        d.phone ?? ""
      )}).`;
    case "draw_completed":
      return `${event.actorName} ran the draw. Positions 1 to ${String(
        d.count ?? ""
      )} are now locked.`;
    case "payment_confirmed":
      return `${event.actorName} confirmed ${formatNaira(
        Number(d.amountKobo ?? 0)
      )} from ${String(d.memberName ?? "member")} for Month ${String(
        d.cycleNo ?? ""
      )}.`;
    case "contribution_marked_late":
      return `${event.actorName} marked ${String(
        d.memberName ?? "member"
      )} late for Month ${String(d.cycleNo ?? "")}.`;
    case "payout_confirmed":
      return `${event.actorName} paid out ${formatNaira(
        Number(d.amountKobo ?? 0)
      )} to ${String(d.memberName ?? "member")} for Month ${String(
        d.cycleNo ?? ""
      )}.`;
    case "reminder_sent":
      return `Reminder sent to ${String(d.memberName ?? "member")} for Month ${String(
        d.cycleNo ?? ""
      )} (stage ${String(d.stage ?? "")}).`;
    default:
      return `${event.actorName}: ${event.kind}`;
  }
}
