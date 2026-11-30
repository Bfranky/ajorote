type PillTone = "paid" | "pending" | "late" | "active" | "draft" | "completed" | "due";

const LABELS: Record<PillTone, string> = {
  paid: "Paid",
  pending: "Pending",
  late: "Late",
  active: "Active",
  draft: "Draft",
  completed: "Completed",
  due: "Due",
};

export function StatusPill({
  status,
  label,
}: {
  status: PillTone | string;
  label?: string;
}) {
  const normalized = (status.toLowerCase() as PillTone) || "pending";
  const text = label ?? LABELS[normalized] ?? status;

  let dotColor = "var(--text-soft)";
  let textColor = "var(--text-soft)";
  let bgColor = "var(--surface-2)";

  if (normalized === "paid" || normalized === "active" || normalized === "completed") {
    dotColor = "var(--primary)";
    textColor = "var(--primary)";
    bgColor = "var(--surface-2)";
  } else if (normalized === "late" || normalized === "due") {
    dotColor = "var(--accent)";
    textColor = "var(--text)";
    bgColor = "#F3ECDC";
  }

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "4px 10px",
        borderRadius: "999px",
        background: bgColor,
        color: textColor,
        fontSize: "13px",
        fontWeight: 600,
        lineHeight: 1.2,
        whiteSpace: "nowrap",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: "7px",
          height: "7px",
          borderRadius: "999px",
          background: dotColor,
        }}
      />
      <span>{text}</span>
    </span>
  );
}
