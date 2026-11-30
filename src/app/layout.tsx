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
  title: "AjoRote — Verified Rotating Group Savings",
  description:
    "Official platform for verified ajo savings groups to track contributions, payout schedules, and immutable group history.",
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
