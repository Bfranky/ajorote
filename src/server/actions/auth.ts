"use server";

import { redirect } from "next/navigation";
import { validatePhone11 } from "@/lib/validate";
import {
  clearSessionCookie,
  setSessionCookie,
} from "@/server/auth";
import {
  createUser,
  findUserByPhone,
  verifyPassword,
} from "@/server/store";

export interface AuthActionState {
  error?: string;
}

export async function signInAction(
  _prev: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const rawPhone = String(formData.get("phone") ?? "");
  const password = String(formData.get("password") ?? "");

  const phoneCheck = validatePhone11(rawPhone);
  if (!phoneCheck.ok) {
    return { error: phoneCheck.error };
  }
  if (!password) {
    return { error: "Enter your password." };
  }

  const user = findUserByPhone(phoneCheck.phone);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { error: "Phone number or password is incorrect." };
  }

  await setSessionCookie(user.id);
  redirect("/groups");
}

export async function registerAction(
  _prev: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const rawPhone = String(formData.get("phone") ?? "");
  const password = String(formData.get("password") ?? "");

  if (fullName.length < 2) {
    return { error: "Enter your full name." };
  }

  const phoneCheck = validatePhone11(rawPhone);
  if (!phoneCheck.ok) {
    return { error: phoneCheck.error };
  }

  if (password.length < 6) {
    return { error: "Password must be at least 6 characters." };
  }

  try {
    const user = createUser({
      fullName,
      phone: phoneCheck.phone,
      password,
    });
    await setSessionCookie(user.id);
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Could not create account.",
    };
  }

  redirect("/groups");
}

export async function signOutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/sign-in");
}
