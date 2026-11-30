"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/Button";
import { Field, inputStyle } from "@/components/Field";
import {
  AuthActionState,
  registerAction,
  signInAction,
} from "@/server/actions/auth";

export function SignInForm() {
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [signInState, signInFormAction, signInPending] = useActionState<
    AuthActionState,
    FormData
  >(signInAction, {});
  const [regState, regFormAction, regPending] = useActionState<
    AuthActionState,
    FormData
  >(registerAction, {});

  const error = mode === "signin" ? signInState.error : regState.error;
  const pending = mode === "signin" ? signInPending : regPending;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div
        style={{
          display: "flex",
          gap: "8px",
          borderBottom: "1px solid var(--line)",
          paddingBottom: "8px",
        }}
      >
        <button
          type="button"
          onClick={() => setMode("signin")}
          className="btn btn-quiet"
          style={{
            borderBottom:
              mode === "signin"
                ? "2.5px solid var(--primary)"
                : "2.5px solid transparent",
            borderRadius: 0,
          }}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => setMode("register")}
          className="btn btn-quiet"
          style={{
            borderBottom:
              mode === "register"
                ? "2.5px solid var(--primary)"
                : "2.5px solid transparent",
            borderRadius: 0,
          }}
        >
          Create account
        </button>
      </div>

      <form
        action={mode === "signin" ? signInFormAction : regFormAction}
        style={{ display: "flex", flexDirection: "column", gap: "16px" }}
      >
        {mode === "register" && (
          <Field id="fullName" label="Full name">
            <input
              id="fullName"
              name="fullName"
              type="text"
              required
              autoComplete="name"
              placeholder="Adaeze Nwosu"
              style={inputStyle}
            />
          </Field>
        )}

        <Field
          id="phone"
          label="Phone number"
          hint="11-digit Nigerian number, for example 08031234567"
        >
          <input
            id="phone"
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            placeholder="08031234567"
            style={inputStyle}
          />
        </Field>

        <Field id="password" label="Password">
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete={
              mode === "signin" ? "current-password" : "new-password"
            }
            placeholder="Enter password"
            style={inputStyle}
          />
        </Field>

        {error && (
          <p
            role="alert"
            style={{
              margin: 0,
              fontSize: "14px",
              fontWeight: 600,
              color: "var(--danger)",
            }}
          >
            {error}
          </p>
        )}

        <div style={{ marginTop: "8px" }}>
          <Button type="submit" disabled={pending}>
            {pending
              ? "Please wait..."
              : mode === "signin"
                ? "Sign in"
                : "Create account"}
          </Button>
        </div>
      </form>

      <div
        style={{
          marginTop: "8px",
          padding: "14px",
          borderRadius: "var(--r-control)",
          background: "var(--surface-2)",
          fontSize: "13px",
          color: "var(--text-soft)",
        }}
      >
        <strong style={{ color: "var(--primary)" }}>Pilot test accounts:</strong>
        <div>Admin: 08031234567 / pilot1234</div>
        <div>Member: 08059876543 / pilot1234</div>
      </div>
    </div>
  );
}
