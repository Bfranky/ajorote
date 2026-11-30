"use server";

import { redirect } from "next/navigation";
import {
  validateBvn11,
  validateDateOfBirth,
  validateNin11,
  validatePhone11,
} from "@/lib/validate";
import { clearSessionCookie, setSessionCookie } from "@/server/auth";
import {
  hashGovernmentId,
  verifyGovernmentIdentity,
} from "@/server/services/kyc";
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

  const user = await findUserByPhone(phoneCheck.phone);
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
  const rawDob = String(formData.get("dateOfBirth") ?? "");
  const rawPhone = String(formData.get("phone") ?? "");
  const rawBvn = String(formData.get("bvn") ?? "");
  const rawNin = String(formData.get("nin") ?? "");
  const residentialAddress = String(
    formData.get("residentialAddress") ?? ""
  ).trim();
  const stateOfResidence = String(
    formData.get("stateOfResidence") ?? ""
  ).trim();
  const password = String(formData.get("password") ?? "");

  if (fullName.split(/\s+/).filter(Boolean).length < 2) {
    return { error: "Enter your full legal name (first and last name as on your BVN/NIN)." };
  }

  const dobCheck = validateDateOfBirth(rawDob);
  if (!dobCheck.ok) {
    return { error: dobCheck.error };
  }

  const phoneCheck = validatePhone11(rawPhone);
  if (!phoneCheck.ok) {
    return { error: phoneCheck.error };
  }

  const bvnCheck = validateBvn11(rawBvn);
  if (!bvnCheck.ok) {
    return { error: bvnCheck.error };
  }

  const ninCheck = validateNin11(rawNin);
  if (!ninCheck.ok) {
    return { error: ninCheck.error };
  }

  if (residentialAddress.length < 5) {
    return { error: "Enter your current residential address." };
  }

  if (stateOfResidence.length < 2) {
    return { error: "Select your state of residence." };
  }

  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  const kycResult = await verifyGovernmentIdentity({
    fullName,
    dateOfBirth: dobCheck.dateOfBirth,
    phone: phoneCheck.phone,
    bvn: bvnCheck.bvn,
    nin: ninCheck.nin,
  });

  if (kycResult.configured && kycResult.status === "failed") {
    return { error: kycResult.message };
  }

  try {
    const user = await createUser({
      fullName,
      phone: phoneCheck.phone,
      password,
      dateOfBirth: dobCheck.dateOfBirth,
      residentialAddress,
      stateOfResidence,
      bvnLast4: bvnCheck.bvn.slice(-4),
      bvnHash: hashGovernmentId(bvnCheck.bvn),
      bvnVerified: kycResult.bvnVerified,
      ninLast4: ninCheck.nin.slice(-4),
      ninHash: hashGovernmentId(ninCheck.nin),
      ninVerified: kycResult.ninVerified,
      kycStatus: kycResult.status,
      kycProvider: kycResult.provider === "none" ? null : kycResult.provider,
      kycReference: kycResult.reference,
      kycVerifiedAt: kycResult.verifiedAt,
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
