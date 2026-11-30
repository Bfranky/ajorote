"use client";

import { useActionState } from "react";
import { Button } from "@/components/Button";
import { Field, inputStyle } from "@/components/Field";
import { NIGERIAN_STATES } from "@/lib/states";
import { KycActionState, verifyKycAction } from "@/server/actions/kyc";

export function KycVerificationForm({
  defaultValues,
}: {
  defaultValues: {
    fullName: string;
    dateOfBirth: string;
    residentialAddress: string;
    stateOfResidence: string;
    bvnLast4: string | null;
    ninLast4: string | null;
    bvnVerified: boolean;
    ninVerified: boolean;
    kycStatus: string;
  };
}) {
  const [state, formAction, pending] = useActionState<KycActionState, FormData>(
    verifyKycAction,
    {}
  );

  return (
    <form
      action={formAction}
      style={{ display: "flex", flexDirection: "column", gap: "16px" }}
    >
      <Field
        id="fullName"
        label="Legal full name"
        hint="Exact name as registered on your BVN and NIN"
      >
        <input
          id="fullName"
          name="fullName"
          type="text"
          required
          defaultValue={defaultValues.fullName}
          style={inputStyle}
        />
      </Field>

      <Field id="dateOfBirth" label="Date of birth">
        <input
          id="dateOfBirth"
          name="dateOfBirth"
          type="date"
          required
          defaultValue={defaultValues.dateOfBirth}
          style={inputStyle}
        />
      </Field>

      <Field
        id="bvn"
        label="Bank Verification Number (BVN)"
        hint={
          defaultValues.bvnLast4
            ? `Currently linked: *******${defaultValues.bvnLast4} (${defaultValues.bvnVerified ? "Verified" : "Pending"})`
            : "11-digit NIBSS BVN"
        }
      >
        <input
          id="bvn"
          name="bvn"
          type="text"
          inputMode="numeric"
          maxLength={11}
          required
          placeholder="Enter 11-digit BVN"
          style={inputStyle}
        />
      </Field>

      <Field
        id="nin"
        label="National Identification Number (NIN)"
        hint={
          defaultValues.ninLast4
            ? `Currently linked: *******${defaultValues.ninLast4} (${defaultValues.ninVerified ? "Verified" : "Pending"})`
            : "11-digit NIMC NIN"
        }
      >
        <input
          id="nin"
          name="nin"
          type="text"
          inputMode="numeric"
          maxLength={11}
          required
          placeholder="Enter 11-digit NIN"
          style={inputStyle}
        />
      </Field>

      <Field id="residentialAddress" label="Residential address">
        <input
          id="residentialAddress"
          name="residentialAddress"
          type="text"
          required
          defaultValue={defaultValues.residentialAddress}
          placeholder="House number, street, city"
          style={inputStyle}
        />
      </Field>

      <Field id="stateOfResidence" label="State of residence">
        <select
          id="stateOfResidence"
          name="stateOfResidence"
          required
          defaultValue={defaultValues.stateOfResidence || ""}
          style={inputStyle}
        >
          <option value="" disabled>
            Select state
          </option>
          {NIGERIAN_STATES.map((state) => (
            <option key={state} value={state}>
              {state}
            </option>
          ))}
        </select>
      </Field>

      {state.error && (
        <p
          role="alert"
          style={{
            margin: 0,
            fontSize: "14px",
            fontWeight: 600,
            color: "var(--danger)",
          }}
        >
          {state.error}
        </p>
      )}

      {state.success && (
        <p
          style={{
            margin: 0,
            fontSize: "14px",
            fontWeight: 600,
            color: "var(--primary)",
          }}
        >
          {state.success}
        </p>
      )}

      <div style={{ marginTop: "8px" }}>
        <Button type="submit" disabled={pending}>
          {pending ? "Verifying BVN & NIN..." : "Save & Verify Identity"}
        </Button>
      </div>
    </form>
  );
}
