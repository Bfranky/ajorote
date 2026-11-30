"use server";

import { revalidatePath } from "next/cache";
import { validatePhone11 } from "@/lib/validate";
import { requireUser } from "@/server/auth";
import { addMemberToGroup } from "@/server/store";

export interface MemberActionState {
  error?: string;
  success?: string;
}

export async function addMemberAction(
  groupId: string,
  _prev: MemberActionState,
  formData: FormData
): Promise<MemberActionState> {
  const user = await requireUser();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const rawPhone = String(formData.get("phone") ?? "");

  if (fullName.length < 2) {
    return { error: "Enter the member's full name." };
  }

  const phoneCheck = validatePhone11(rawPhone);
  if (!phoneCheck.ok) {
    return { error: phoneCheck.error };
  }

  try {
    await addMemberToGroup({
      groupId,
      actor: user,
      fullName,
      phone: phoneCheck.phone,
    });
    revalidatePath(`/groups/${groupId}/members`);
    revalidatePath(`/groups/${groupId}`);
    return { success: `${fullName} added.` };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Could not add member.",
    };
  }
}
