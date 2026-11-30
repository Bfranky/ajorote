"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/server/auth";
import { runGroupDraw } from "@/server/store";

export interface DrawActionState {
  error?: string;
}

export async function runDrawAction(
  groupId: string,
  _prev: DrawActionState
): Promise<DrawActionState> {
  const user = await requireUser();

  try {
    await runGroupDraw({ groupId, actor: user });
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Could not run draw.",
    };
  }

  revalidatePath(`/groups/${groupId}`);
  revalidatePath(`/groups/${groupId}/members`);
  revalidatePath(`/groups/${groupId}/schedule`);
  revalidatePath(`/groups/${groupId}/history`);
  redirect(`/groups/${groupId}`);
}
