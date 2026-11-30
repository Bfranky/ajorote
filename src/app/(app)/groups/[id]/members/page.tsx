import Link from "next/link";
import { notFound } from "next/navigation";
import { GroupNav } from "@/components/GroupNav";
import { MembersManager } from "@/components/MembersManager";
import { StatusPill } from "@/components/StatusPill";
import { requireUser } from "@/server/auth";
import { getGroupOverview } from "@/server/store";

export default async function GroupMembersPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const overview = await getGroupOverview(id, user);
  if (!overview) notFound();

  const { group, membership, members } = overview;
  const isAdmin = membership.role === "admin";

  return (
    <div className="container-app">
      <Link
        href={`/groups/${group.id}`}
        className="btn btn-quiet"
        style={{ paddingLeft: 0, minHeight: "36px", fontSize: "14px" }}
      >
        ← {group.name}
      </Link>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          marginTop: "4px",
          marginBottom: "12px",
        }}
      >
        <h1 style={{ fontSize: "30px" }}>Members</h1>
        <StatusPill status={group.status} />
      </div>

      <GroupNav groupId={group.id} active="members" />

      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        <MembersManager
          groupId={group.id}
          isAdmin={isAdmin}
          isDraft={group.status === "draft"}
          currentCount={members.length}
          targetSize={group.size}
        />

        <section>
          <h2 style={{ fontSize: "17px", marginBottom: "12px" }}>
            Group list ({members.length} of {group.size})
          </h2>

          {members.length === 0 ? (
            <p style={{ color: "var(--text-soft)" }}>
              No members yet. Add the first member.
            </p>
          ) : (
            <div
              style={{
                borderRadius: "var(--r-control)",
                border: "1px solid var(--line)",
                background: "#ffffff",
                overflow: "hidden",
              }}
            >
              {members.map((member, idx) => (
                <div
                  key={member.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                    padding: "14px 16px",
                    borderTop: idx > 0 ? "1px solid var(--line)" : "none",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: "var(--text)" }}>
                      {member.fullName}
                    </div>
                    <div style={{ fontSize: "13px", color: "var(--text-soft)" }}>
                      {member.phone} ·{" "}
                      {member.role === "admin" ? "Admin" : "Member"}
                    </div>
                  </div>

                  <span
                    style={{
                      fontSize: "14px",
                      fontWeight: 600,
                      color: member.position
                        ? "var(--primary)"
                        : "var(--text-soft)",
                    }}
                  >
                    {member.position ? `Position #${member.position}` : "Waiting draw"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
