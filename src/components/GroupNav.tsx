import Link from "next/link";

export function GroupNav({
  groupId,
  active,
}: {
  groupId: string;
  active: "overview" | "members" | "schedule" | "history";
}) {
  const tabs: Array<{
    key: "overview" | "members" | "schedule" | "history";
    label: string;
    href: string;
  }> = [
    { key: "overview", label: "Overview", href: `/groups/${groupId}` },
    { key: "members", label: "Members", href: `/groups/${groupId}/members` },
    { key: "schedule", label: "Schedule", href: `/groups/${groupId}/schedule` },
    { key: "history", label: "History", href: `/groups/${groupId}/history` },
  ];

  return (
    <nav
      aria-label="Group sections"
      style={{
        display: "flex",
        gap: "4px",
        borderBottom: "1px solid var(--line)",
        marginBottom: "24px",
        overflowX: "auto",
      }}
    >
      {tabs.map((tab) => {
        const isCurrent = tab.key === active;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={isCurrent ? "page" : undefined}
            style={{
              display: "inline-flex",
              alignItems: "center",
              minHeight: "48px",
              padding: "0 14px",
              fontSize: "15px",
              fontWeight: 600,
              color: isCurrent ? "var(--primary)" : "var(--text-soft)",
              borderBottom: isCurrent
                ? "2.5px solid var(--primary)"
                : "2.5px solid transparent",
              whiteSpace: "nowrap",
            }}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
