import { formatNaira } from "@/lib/money";

export function Money({
  kobo,
  accent = false,
  size = "md",
}: {
  kobo: number;
  accent?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const fontSize = size === "lg" ? "30px" : size === "sm" ? "15px" : "22px";
  return (
    <span
      style={{
        fontWeight: 600,
        fontSize,
        lineHeight: 1.2,
        color: accent ? "var(--accent)" : "var(--primary)",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {formatNaira(kobo)}
    </span>
  );
}
