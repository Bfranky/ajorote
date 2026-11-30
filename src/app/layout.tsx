import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "@/styles/tokens.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ajo Ledger — Rotating Group Savings",
  description:
    "One clear place for your ajo group to track monthly payments, payout order, and group history.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={manrope.variable}>
      <body>{children}</body>
    </html>
  );
}
