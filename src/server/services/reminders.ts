import { formatNaira } from "@/lib/money";
import { sendSms } from "@/server/services/sms";
import { getDueReminders, markReminderSent } from "@/server/store";

export async function runDailyReminders(): Promise<{
  processed: number;
  sent: number;
}> {
  const dueList = await getDueReminders();
  let sentCount = 0;

  for (const item of dueList) {
    const amount = formatNaira(item.amountKobo);
    let text = "";
    if (item.stage === 1) {
      text = `${item.groupName}: Your Month ${item.cycleNo} ajo contribution (${amount}) is due in 3 days on ${item.dueDate}.`;
    } else if (item.stage === 2) {
      text = `${item.groupName}: Your Month ${item.cycleNo} ajo contribution (${amount}) is due today (${item.dueDate}).`;
    } else {
      text = `${item.groupName}: Your Month ${item.cycleNo} ajo contribution (${amount}) is overdue. Please pay and notify the admin.`;
    }

    const res = await sendSms(item.phone, text);
    if (res.sent) sentCount += 1;

    await markReminderSent({
      contributionId: item.contributionId,
      groupId: item.groupId,
      memberName: item.memberName,
      cycleNo: item.cycleNo,
      stage: item.stage,
    });
  }

  return { processed: dueList.length, sent: sentCount };
}
