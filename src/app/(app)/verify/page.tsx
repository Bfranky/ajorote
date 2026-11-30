import Link from "next/link";
import { KycVerificationForm } from "@/components/KycVerificationForm";
import { requireUser } from "@/server/auth";

export default async function VerifyIdentityPage() {
  const user = await requireUser();

  return (
    <div className="container-app">
      <Link
        href="/groups"
        className="btn btn-quiet"
        style={{ paddingLeft: 0, minHeight: "36px", fontSize: "14px" }}
      >
        ← My groups
      </Link>

      <h1 style={{ fontSize: "30px", marginTop: "4px", marginBottom: "8px" }}>
        Government Identity Verification
      </h1>
      <p style={{ margin: "0 0 20px", color: "var(--text-soft)" }}>
        Link your legal name, Bank Verification Number (BVN), and National
        Identification Number (NIN) for official group membership.
      </p>

      <div
        style={{
          marginBottom: "24px",
          padding: "16px",
          borderRadius: "var(--r-control)",
          border: "1px solid var(--line)",
          background: "#ffffff",
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          fontSize: "14px",
        }}
      >
        <div>
          <strong>Status:</strong>{" "}
          <span
            style={{
              textTransform: "capitalize",
              fontWeight: 600,
              color:
                user.kycStatus === "verified"
                  ? "var(--primary)"
                  : "var(--text)",
            }}
          >
            {user.kycStatus}
          </span>
        </div>
        <div>
          <strong>BVN:</strong>{" "}
          {user.bvnLast4
            ? `*******${user.bvnLast4} (${user.bvnVerified ? "Verified" : "Pending"})`
            : "Not linked"}
        </div>
        <div>
          <strong>NIN:</strong>{" "}
          {user.ninLast4
            ? `*******${user.ninLast4} (${user.ninVerified ? "Verified" : "Pending"})`
            : "Not linked"}
        </div>
      </div>

      <KycVerificationForm
        defaultValues={{
          fullName: user.fullName,
          dateOfBirth: user.dateOfBirth ?? "",
          residentialAddress: user.residentialAddress ?? "",
          stateOfResidence: user.stateOfResidence ?? "",
          bvnLast4: user.bvnLast4,
          ninLast4: user.ninLast4,
          bvnVerified: user.bvnVerified,
          ninVerified: user.ninVerified,
          kycStatus: user.kycStatus,
        }}
      />
    </div>
  );
}
