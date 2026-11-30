"use server";

import { revalidatePath } from "next/cache";
import {
  validateBvn11,
  validateDateOfBirth,
  validateNin11,
} from "@/lib/validate";
import { requireUser } from "@/server/auth";
import {
  hashGovernmentId,
  verifyGovernmentIdentity,
} from "@/server/services/kyc";
import { updateUserKyc } from "@/server/store";

export interface KycActionState {
  error?: string;
  success?: string;
}

export async function verifyKycAction(
  _prev: KycActionState,
  formData: FormData
): Promise<KycActionState> {
  const user = await requireUser();

  const fullName = String(formData.get("fullName") ?? "").trim();
  const rawDob = String(formData.get("dateOfBirth") ?? "");
  const rawBvn = String(formData.get("bvn") ?? "");
  const rawNin = String(formData.get("nin") ?? "");
  const residentialAddress = String(
    formData.get("residentialAddress") ?? ""
  ).trim();
  const stateOfResidence = String(
    formData.get("stateOfResidence") ?? ""
  ).trim();

  if (fullName.split(/\s+/).filter(Boolean).length < 2) {
    return {
      error:
        "Enter your full legal name (first and last name as on your BVN/NIN).",
    };
  }

  const dobCheck = validateDateOfBirth(rawDob);
  if (!dobCheck.ok) {
    return { error: dobCheck.error };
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

  const kycResult = await verifyGovernmentIdentity({
    fullName,
    dateOfBirth: dobCheck.dateOfBirth,
    phone: user.phone,
    bvn: bvnCheck.bvn,
    nin: ninCheck.nin,
  });

  await updateUserKyc({
    userId: user.id,
    fullName,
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

  revalidatePath("/verify");
  revalidatePath("/groups");

  if (kycResult.status === "failed") {
    return { error: kycResult.message };
  }

  return { success: kycResult.message };
}
