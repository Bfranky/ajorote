"use server";

import { redirect } from "next/navigation";
import { nairaToKobo } from "@/lib/money";
import { requireUser } from "@/server/auth";
import { createGroup } from "@/server/store";

export interface GroupActionState {
  error?: string;
}

export async function createGroupAction(
  _prev: GroupActionState,
  formData: FormData
): Promise<GroupActionState> {
  const user = await requireUser();

  const name = String(formData.get("name") ?? "").trim();
  const amountNaira = Number(formData.get("amountNaira") ?? 0);
  const size = Number(formData.get("size") ?? 0);
  const startMonthRaw = String(formData.get("startMonth") ?? "").trim();

  if (name.length < 2) {
    return { error: "Group name must be at least 2 characters." };
  }
  if (!Number.isFinite(amountNaira) || amountNaira < 500) {
    return { error: "Monthly amount must be at least 500 naira." };
  }
  if (!Number.isInteger(size) || size < 2 || size > 50) {
    return { error: "Number of members must be between 2 and 50." };
  }
  if (!/^\d{4}-\d{2}$/.test(startMonthRaw)) {
    return { error: "Select a valid start month." };
  }

  const group = await createGroup({
    user,
    name,
    amountKobo: nairaToKobo(amountNaira),
    size,
    startMonth: `${startMonthRaw}-01`,
  });

  redirect(`/groups/${group.id}/members`);
}
