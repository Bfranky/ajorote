import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { findUserById } from "@/server/store";
import { UserRecord } from "@/server/types";

const SESSION_COOKIE = "ajo_session";
const SECRET =
  process.env.BETTER_AUTH_SECRET || "ajo-pilot-dev-secret-change-in-prod";

function signToken(userId: string): string {
  const sig = crypto
    .createHmac("sha256", SECRET)
    .update(userId)
    .digest("hex");
  return `${userId}.${sig}`;
}

function verifyToken(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [userId, sig] = parts;
  const expected = crypto
    .createHmac("sha256", SECRET)
    .update(userId)
    .digest("hex");
  if (sig.length !== expected.length) return null;
  const valid = crypto.timingSafeEqual(
    Buffer.from(sig, "hex"),
    Buffer.from(expected, "hex")
  );
  return valid ? userId : null;
}

export async function setSessionCookie(userId: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, signToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<UserRecord | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const userId = verifyToken(raw);
  if (!userId) return null;
  return findUserById(userId);
}

export async function requireUser(): Promise<UserRecord> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/sign-in");
  }
  return user;
}
