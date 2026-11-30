export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("234") && digits.length === 13) {
    return `0${digits.slice(3)}`;
  }
  return digits;
}

export function validatePhone11(
  raw: string
): { ok: true; phone: string } | { ok: false; error: string } {
  const phone = normalizePhone(raw);
  if (phone.length !== 11 || !phone.startsWith("0")) {
    return { ok: false, error: "Phone number must be 11 digits (e.g. 08031234567)." };
  }
  return { ok: true, phone };
}

export function validateBvn11(
  raw: string
): { ok: true; bvn: string } | { ok: false; error: string } {
  const bvn = raw.replace(/\D/g, "");
  if (bvn.length !== 11) {
    return { ok: false, error: "BVN must be exactly 11 digits." };
  }
  return { ok: true, bvn };
}

export function validateNin11(
  raw: string
): { ok: true; nin: string } | { ok: false; error: string } {
  const nin = raw.replace(/\D/g, "");
  if (nin.length !== 11) {
    return { ok: false, error: "NIN must be exactly 11 digits." };
  }
  return { ok: true, nin };
}

export function validateDateOfBirth(
  raw: string
): { ok: true; dateOfBirth: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return { ok: false, error: "Enter a valid date of birth (YYYY-MM-DD)." };
  }
  const dob = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(dob.getTime())) {
    return { ok: false, error: "Enter a valid date of birth." };
  }
  const now = new Date();
  const age = now.getUTCFullYear() - dob.getUTCFullYear();
  if (age < 18 || age > 120) {
    return { ok: false, error: "You must be at least 18 years old to register." };
  }
  return { ok: true, dateOfBirth: trimmed };
}
