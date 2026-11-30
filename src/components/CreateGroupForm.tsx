"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/Button";
import { Field, inputStyle } from "@/components/Field";
import { createGroupAction, GroupActionState } from "@/server/actions/groups";

export function CreateGroupForm({ defaultMonth }: { defaultMonth: string }) {
  const [state, formAction, pending] = useActionState<
    GroupActionState,
    FormData
  >(createGroupAction, {});

  return (
    <form
      action={formAction}
      style={{ display: "flex", flexDirection: "column", gap: "18px" }}
    >
      <Field id="name" label="Group name">
        <input
          id="name"
          name="name"
          type="text"
          required
          placeholder="Family Monthly Ajo"
          style={inputStyle}
        />
      </Field>

      <Field
        id="amountNaira"
        label="Monthly amount (naira)"
        hint="Every member pays this amount each month."
      >
        <input
          id="amountNaira"
          name="amountNaira"
          type="number"
          min={500}
          step={500}
          required
          placeholder="10000"
          style={inputStyle}
        />
      </Field>

      <Field
        id="size"
        label="Number of members"
        hint="Between 2 and 50 people. The cycle runs for this many months."
      >
        <input
          id="size"
          name="size"
          type="number"
          min={2}
          max={50}
          step={1}
          required
          placeholder="6"
          style={inputStyle}
        />
      </Field>

      <Field id="startMonth" label="Start month">
        <input
          id="startMonth"
          name="startMonth"
          type="month"
          required
          defaultValue={defaultMonth}
          style={inputStyle}
        />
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

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          marginTop: "12px",
        }}
      >
        <Button type="submit" disabled={pending}>
          {pending ? "Creating..." : "Create group"}
        </Button>
        <Link href="/groups" className="btn btn-quiet">
          Cancel
        </Link>
      </div>
    </form>
  );
}
