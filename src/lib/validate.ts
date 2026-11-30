export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("234") && digits.length === 13) {
    return `0${digits.slice(3)}`;
  }
  return digits;
}

export function validatePhone11(raw: string): { ok: true; phone: string } | { ok: false; error: string } {
  const phone = normalizePhone(raw);
  if (phone.length !== 11 || !phone.startsWith("0")) {
    return { ok: false, error: "Phone number must be 11 digits." };
  }
  return { ok: true, phone };
}
