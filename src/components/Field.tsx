import { ReactNode } from "react";

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

export function Field({ id, label, hint, error, children }: FieldProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
      <label
        htmlFor={id}
        style={{ fontSize: "15px", fontWeight: 600, color: "var(--text)" }}
      >
        {label}
      </label>
      {children}
      {hint && !error && (
        <span style={{ fontSize: "13px", color: "var(--text-soft)" }}>
          {hint}
        </span>
      )}
      {error && (
        <span
          role="alert"
          style={{ fontSize: "13px", fontWeight: 600, color: "var(--danger)" }}
        >
          {error}
        </span>
      )}
    </div>
  );
}

export const inputStyle: React.CSSProperties = {
  minHeight: "48px",
  width: "100%",
  padding: "12px 14px",
  borderRadius: "var(--r-control)",
  border: "1.5px solid var(--line)",
  background: "#ffffff",
  color: "var(--text)",
  fontSize: "15px",
  fontFamily: "inherit",
  fontWeight: 500,
};
