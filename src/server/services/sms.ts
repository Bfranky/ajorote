export async function sendSms(phone: string, message: string): Promise<{ sent: boolean; providerId?: string }> {
  const apiKey = process.env.TERMII_API_KEY;
  const senderId = process.env.TERMII_SENDER_ID || "AjoLedger";

  // Convert local 080... to 23480... for Termii
  const to = phone.startsWith("0") ? `234${phone.slice(1)}` : phone;

  if (!apiKey) {
    console.info(`[SMS dev log] To ${to}: ${message}`);
    return { sent: false };
  }

  const response = await fetch("https://api.ng.termii.com/api/sms/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      to,
      from: senderId,
      sms: message,
      type: "plain",
      channel: "generic",
      api_key: apiKey,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("Termii SMS failed:", errText);
    return { sent: false };
  }

  const data = (await response.json()) as { message_id?: string };
  return { sent: true, providerId: data.message_id };
}
