import { NextRequest, NextResponse } from "next/server";
import { runDailyReminders } from "@/server/services/reminders";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (secret && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await runDailyReminders();
  return NextResponse.json({ ok: true, ...result });
}
