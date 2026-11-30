"use client";

import { useActionState, useRef } from "react";
import { Button } from "@/components/Button";
import { Field, inputStyle } from "@/components/Field";
import { runDrawAction, DrawActionState } from "@/server/actions/draw";
import { addMemberAction, MemberActionState } from "@/server/actions/members";

export function MembersManager({
  groupId,
  isAdmin,
  isDraft,
  currentCount,
  targetSize,
}: {
  groupId: string;
  isAdmin: boolean;
  isDraft: boolean;
  currentCount: number;
  targetSize: number;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const boundAddMember = addMemberAction.bind(null, groupId);
  const boundRunDraw = runDrawAction.bind(null, groupId);

  const [addState, addFormAction, addPending] = useActionState<
    MemberActionState,
    FormData
  >(boundAddMember, {});
  const [drawState, drawFormAction, drawPending] = useActionState<
    DrawActionState,
    FormData
  >(boundRunDraw, {});

  if (!isAdmin || !isDraft) {
    return null;
  }

  const canAddMore = currentCount < targetSize;
  const readyForDraw = currentCount === targetSize;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {canAddMore && (
        <section
          style={{
            padding: "20px",
            borderRadius: "var(--r-control)",
            border: "1px solid var(--line)",
            background: "#ffffff",
          }}
        >
          <h2 style={{ fontSize: "17px", marginBottom: "14px" }}>
            Add member ({currentCount} of {targetSize})
          </h2>

          <form
            ref={formRef}
            action={async (fd) => {
              await addFormAction(fd);
              formRef.current?.reset();
            }}
            style={{ display: "flex", flexDirection: "column", gap: "14px" }}
          >
            <Field id="fullName" label="Full name">
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                placeholder="Tunde Balogun"
                style={inputStyle}
              />
            </Field>

            <Field
              id="phone"
              label="Phone number"
              hint="11-digit Nigerian number"
            >
              <input
                id="phone"
                name="phone"
                type="tel"
                required
                placeholder="08059876543"
                style={inputStyle}
              />
            </Field>

            {addState.error && (
              <p
                role="alert"
                style={{
                  margin: 0,
                  fontSize: "14px",
                  fontWeight: 600,
                  color: "var(--danger)",
                }}
              >
                {addState.error}
              </p>
            )}

            {addState.success && (
              <p
                style={{
                  margin: 0,
                  fontSize: "14px",
                  fontWeight: 600,
                  color: "var(--primary)",
                }}
              >
                {addState.success}
              </p>
            )}

            <div style={{ marginTop: "6px" }}>
              <Button type="submit" variant="secondary" disabled={addPending}>
                {addPending ? "Adding..." : "Add member"}
              </Button>
            </div>
          </form>
        </section>
      )}

      <section
        style={{
          padding: "20px",
          borderRadius: "var(--r-control)",
          border: "1px solid var(--line)",
          background: "#ffffff",
        }}
      >
        <h2 style={{ fontSize: "17px", marginBottom: "8px" }}>Run draw</h2>
        <p style={{ margin: "0 0 16px", color: "var(--text-soft)" }}>
          {readyForDraw
            ? "All members are in. Running the draw assigns positions 1 to " +
              targetSize +
              " at random. This runs once and cannot be repeated."
            : `Add ${targetSize - currentCount} more member${
                targetSize - currentCount === 1 ? "" : "s"
              } before running the draw.`}
        </p>

        {drawState.error && (
          <p
            role="alert"
            style={{
              margin: "0 0 12px",
              fontSize: "14px",
              fontWeight: 600,
              color: "var(--danger)",
            }}
          >
            {drawState.error}
          </p>
        )}

        <form action={drawFormAction}>
          <Button type="submit" disabled={!readyForDraw || drawPending}>
            {drawPending ? "Running draw..." : "Run draw"}
          </Button>
        </form>
      </section>
    </div>
  );
}
