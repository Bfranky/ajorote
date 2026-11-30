import { CreateGroupForm } from "@/components/CreateGroupForm";

export default function NewGroupPage() {
  const defaultMonth = new Date().toISOString().slice(0, 7);

  return (
    <div className="container-app">
      <h1 style={{ fontSize: "30px", marginBottom: "8px" }}>Create group</h1>
      <p style={{ margin: "0 0 24px", color: "var(--text-soft)" }}>
        Set the monthly contribution and number of members. You can add members
        next.
      </p>
      <CreateGroupForm defaultMonth={defaultMonth} />
    </div>
  );
}
