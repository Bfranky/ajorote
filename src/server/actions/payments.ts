"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth";
import {
  confirmContributionPayment,
  confirmCyclePayout,
  markContributionLate,
} from "@/server/store";

export async function confirmPaymentAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const groupId = String(formData.get("groupId") ?? "");
  const contributionId = String(formData.get("contributionId") ?? "");

  await confirmContributionPayment({
    groupId,
    contributionId,
    actor: user,
  });

  revalidatePath(`/groups/${groupId}`);
  revalidatePath(`/groups/${groupId}/history`);
}

export async function markLateAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const groupId = String(formData.get("groupId") ?? "");
  const contributionId = String(formData.get("contributionId") ?? "");

  await markContributionLate({
    groupId,
    contributionId,
    actor: user,
  });

  revalidatePath(`/groups/${groupId}`);
  revalidatePath(`/groups/${groupId}/history`);
}

export async function confirmPayoutAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const groupId = String(formData.get("groupId") ?? "");
  const cycleId = String(formData.get("cycleId") ?? "");

  await confirmCyclePayout({
    groupId,
    cycleId,
    actor: user,
  });

  revalidatePath(`/groups/${groupId}`);
  revalidatePath(`/groups/${groupId}/schedule`);
  revalidatePath(`/groups/${groupId}/history`);
}
