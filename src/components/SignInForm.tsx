"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/Button";
import { Field, inputStyle } from "@/components/Field";
import { NIGERIAN_STATES } from "@/lib/states";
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
          <>
            <Field
              id="fullName"
              label="Legal full name"
              hint="Enter your exact legal name as registered on your BVN and NIN"
            >
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                autoComplete="name"
                placeholder="First Middle Last"
                style={inputStyle}
              />
            </Field>

            <Field
              id="dateOfBirth"
              label="Date of birth"
              hint="Must match your government ID record"
            >
              <input
                id="dateOfBirth"
                name="dateOfBirth"
                type="date"
                required
                autoComplete="bday"
                style={inputStyle}
              />
            </Field>
          </>
        )}

        <Field
          id="phone"
          label="Phone number"
          hint="11-digit Nigerian number (e.g. 08031234567)"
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

        {mode === "register" && (
          <>
            <Field
              id="bvn"
              label="Bank Verification Number (BVN)"
              hint="11-digit NIBSS BVN for identity verification"
            >
              <input
                id="bvn"
                name="bvn"
                type="text"
                inputMode="numeric"
                maxLength={11}
                required
                placeholder="11-digit BVN"
                style={inputStyle}
              />
            </Field>

            <Field
              id="nin"
              label="National Identification Number (NIN)"
              hint="11-digit NIMC NIN to link your government profile"
            >
              <input
                id="nin"
                name="nin"
                type="text"
                inputMode="numeric"
                maxLength={11}
                required
                placeholder="11-digit NIN"
                style={inputStyle}
              />
            </Field>

            <Field id="residentialAddress" label="Residential address">
              <input
                id="residentialAddress"
                name="residentialAddress"
                type="text"
                required
                autoComplete="street-address"
                placeholder="House number, street, city"
                style={inputStyle}
              />
            </Field>

            <Field id="stateOfResidence" label="State of residence">
              <select
                id="stateOfResidence"
                name="stateOfResidence"
                required
                defaultValue=""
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
          </>
        )}

        <Field
          id="password"
          label="Password"
          hint={mode === "register" ? "Minimum 8 characters" : undefined}
        >
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={mode === "register" ? 8 : undefined}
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
              ? "Verifying & please wait..."
              : mode === "signin"
                ? "Sign in"
                : "Create verified account"}
          </Button>
        </div>
      </form>
    </div>
  );
}
