import crypto from "node:crypto";
import { KycStatus } from "@/server/types";

export type KycProviderName = "dojah" | "prembly" | "qoreid" | "none";

export interface KycVerificationInput {
  fullName: string;
  dateOfBirth: string;
  phone: string;
  bvn: string;
  nin: string;
}

export interface KycVerificationResult {
  configured: boolean;
  provider: KycProviderName;
  status: KycStatus;
  bvnVerified: boolean;
  ninVerified: boolean;
  reference: string | null;
  verifiedAt: string | null;
  message: string;
}

export function hashGovernmentId(value: string): string {
  const secret =
    process.env.BETTER_AUTH_SECRET || "ajorote-id-hash-fallback-secret";
  return crypto.createHmac("sha256", secret).update(value).digest("hex");
}

export function detectKycProvider(): KycProviderName {
  const explicit = (process.env.KYC_PROVIDER || "").trim().toLowerCase();
  if (explicit === "dojah" || explicit === "prembly" || explicit === "qoreid") {
    return explicit;
  }
  if (process.env.DOJAH_API_KEY && process.env.DOJAH_APP_ID) {
    return "dojah";
  }
  if (process.env.PREMBLY_API_KEY) {
    return "prembly";
  }
  if (process.env.QOREID_CLIENT_ID && process.env.QOREID_CLIENT_SECRET) {
    return "qoreid";
  }
  return "none";
}

function namesMatch(submitted: string, first?: string, last?: string): boolean {
  const target = [first, last].filter(Boolean).join(" ").toLowerCase().trim();
  if (!target) return true; // Provider did not return name fields
  const submittedTokens = submitted
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  const targetTokens = target.split(/\s+/).filter((t) => t.length >= 2);
  if (submittedTokens.length === 0 || targetTokens.length === 0) return true;
  const matches = targetTokens.filter((t) => submittedTokens.includes(t));
  return matches.length >= Math.min(2, targetTokens.length);
}

async function verifyWithDojah(
  input: KycVerificationInput
): Promise<KycVerificationResult> {
  const appId = process.env.DOJAH_APP_ID;
  const apiKey = process.env.DOJAH_API_KEY;
  const baseUrl = (process.env.DOJAH_BASE_URL || "https://api.dojah.io").replace(
    /\/$/,
    ""
  );

  if (!appId || !apiKey) {
    return {
      configured: false,
      provider: "dojah",
      status: "pending",
      bvnVerified: false,
      ninVerified: false,
      reference: null,
      verifiedAt: null,
      message:
        "Dojah credentials (DOJAH_APP_ID, DOJAH_API_KEY) are not configured yet. Details saved as pending.",
    };
  }

  const headers = {
    AppId: appId,
    Authorization: apiKey,
    Accept: "application/json",
  };

  const [bvnRes, ninRes] = await Promise.all([
    fetch(`${baseUrl}/api/v1/kyc/bvn/full?bvn=${encodeURIComponent(input.bvn)}`, {
      method: "GET",
      headers,
    }),
    fetch(`${baseUrl}/api/v1/kyc/nin?nin=${encodeURIComponent(input.nin)}`, {
      method: "GET",
      headers,
    }),
  ]);

  if (!bvnRes.ok || !ninRes.ok) {
    return {
      configured: true,
      provider: "dojah",
      status: "failed",
      bvnVerified: bvnRes.ok,
      ninVerified: ninRes.ok,
      reference: null,
      verifiedAt: null,
      message:
        "Could not verify BVN or NIN against government records. Please check the numbers and try again.",
    };
  }

  const bvnJson = (await bvnRes.json()) as {
    entity?: { first_name?: string; last_name?: string; date_of_birth?: string };
  };
  const ninJson = (await ninRes.json()) as {
    entity?: { firstname?: string; surname?: string; birthdate?: string };
  };

  const bvnNameOk = namesMatch(
    input.fullName,
    bvnJson.entity?.first_name,
    bvnJson.entity?.last_name
  );
  const ninNameOk = namesMatch(
    input.fullName,
    ninJson.entity?.firstname,
    ninJson.entity?.surname
  );

  if (!bvnNameOk || !ninNameOk) {
    return {
      configured: true,
      provider: "dojah",
      status: "failed",
      bvnVerified: false,
      ninVerified: false,
      reference: null,
      verifiedAt: null,
      message:
        "Your legal name does not match the name on your BVN or NIN record.",
    };
  }

  const now = new Date().toISOString();
  return {
    configured: true,
    provider: "dojah",
    status: "verified",
    bvnVerified: true,
    ninVerified: true,
    reference: `dojah-${crypto.randomUUID()}`,
    verifiedAt: now,
    message: "BVN and NIN verified successfully.",
  };
}

async function verifyWithPrembly(
  input: KycVerificationInput
): Promise<KycVerificationResult> {
  const apiKey = process.env.PREMBLY_API_KEY;
  const appId = process.env.PREMBLY_APP_ID || "";
  const baseUrl = (
    process.env.PREMBLY_BASE_URL || "https://api.prembly.com"
  ).replace(/\/$/, "");

  if (!apiKey) {
    return {
      configured: false,
      provider: "prembly",
      status: "pending",
      bvnVerified: false,
      ninVerified: false,
      reference: null,
      verifiedAt: null,
      message:
        "Prembly API key (PREMBLY_API_KEY) is not configured yet. Details saved as pending.",
    };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-api-key": apiKey,
  };
  if (appId) headers["app-id"] = appId;

  const [bvnRes, ninRes] = await Promise.all([
    fetch(`${baseUrl}/identitypass/verification/bvn`, {
      method: "POST",
      headers,
      body: JSON.stringify({ number: input.bvn }),
    }),
    fetch(`${baseUrl}/identitypass/verification/nin_wo_face`, {
      method: "POST",
      headers,
      body: JSON.stringify({ number: input.nin }),
    }),
  ]);

  if (!bvnRes.ok || !ninRes.ok) {
    return {
      configured: true,
      provider: "prembly",
      status: "failed",
      bvnVerified: bvnRes.ok,
      ninVerified: ninRes.ok,
      reference: null,
      verifiedAt: null,
      message:
        "Prembly could not verify your BVN or NIN. Please confirm both 11-digit numbers.",
    };
  }

  const bvnJson = (await bvnRes.json()) as {
    status?: boolean;
    verification?: { reference?: string };
    data?: { firstName?: string; lastName?: string };
  };
  const ninJson = (await ninRes.json()) as {
    status?: boolean;
    verification?: { reference?: string };
    nin_data?: { firstname?: string; surname?: string };
  };

  if (!bvnJson.status || !ninJson.status) {
    return {
      configured: true,
      provider: "prembly",
      status: "failed",
      bvnVerified: Boolean(bvnJson.status),
      ninVerified: Boolean(ninJson.status),
      reference: null,
      verifiedAt: null,
      message: "BVN or NIN verification failed.",
    };
  }

  const bvnNameOk = namesMatch(
    input.fullName,
    bvnJson.data?.firstName,
    bvnJson.data?.lastName
  );
  const ninNameOk = namesMatch(
    input.fullName,
    ninJson.nin_data?.firstname,
    ninJson.nin_data?.surname
  );

  if (!bvnNameOk || !ninNameOk) {
    return {
      configured: true,
      provider: "prembly",
      status: "failed",
      bvnVerified: false,
      ninVerified: false,
      reference: null,
      verifiedAt: null,
      message:
        "Your legal name does not match the name on your BVN or NIN record.",
    };
  }

  const now = new Date().toISOString();
  return {
    configured: true,
    provider: "prembly",
    status: "verified",
    bvnVerified: true,
    ninVerified: true,
    reference:
      bvnJson.verification?.reference ||
      ninJson.verification?.reference ||
      `prembly-${crypto.randomUUID()}`,
    verifiedAt: now,
    message: "BVN and NIN verified successfully.",
  };
}

async function verifyWithQoreId(
  input: KycVerificationInput
): Promise<KycVerificationResult> {
  const clientId = process.env.QOREID_CLIENT_ID;
  const clientSecret = process.env.QOREID_CLIENT_SECRET;
  const baseUrl = (
    process.env.QOREID_BASE_URL || "https://api.qoreid.com"
  ).replace(/\/$/, "");

  if (!clientId || !clientSecret) {
    return {
      configured: false,
      provider: "qoreid",
      status: "pending",
      bvnVerified: false,
      ninVerified: false,
      reference: null,
      verifiedAt: null,
      message:
        "QoreID credentials (QOREID_CLIENT_ID, QOREID_CLIENT_SECRET) are not configured yet.",
    };
  }

  const tokenRes = await fetch(`${baseUrl}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clientId, secret: clientSecret }),
  });

  if (!tokenRes.ok) {
    return {
      configured: true,
      provider: "qoreid",
      status: "failed",
      bvnVerified: false,
      ninVerified: false,
      reference: null,
      verifiedAt: null,
      message: "Could not authenticate with QoreID verification service.",
    };
  }

  const tokenJson = (await tokenRes.json()) as { accessToken?: string };
  const accessToken = tokenJson.accessToken;
  if (!accessToken) {
    return {
      configured: true,
      provider: "qoreid",
      status: "failed",
      bvnVerified: false,
      ninVerified: false,
      reference: null,
      verifiedAt: null,
      message: "QoreID did not return an access token.",
    };
  }

  const parts = input.fullName.trim().split(/\s+/);
  const firstname = parts[0] || "";
  const lastname = parts[parts.length - 1] || parts[0] || "";

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
  };

  const [bvnRes, ninRes] = await Promise.all([
    fetch(`${baseUrl}/v1/ng/identities/bvn-basic/${encodeURIComponent(input.bvn)}`, {
      method: "POST",
      headers,
      body: JSON.stringify({ firstname, lastname }),
    }),
    fetch(`${baseUrl}/v1/ng/identities/nin/${encodeURIComponent(input.nin)}`, {
      method: "POST",
      headers,
      body: JSON.stringify({ firstname, lastname }),
    }),
  ]);

  if (!bvnRes.ok || !ninRes.ok) {
    return {
      configured: true,
      provider: "qoreid",
      status: "failed",
      bvnVerified: bvnRes.ok,
      ninVerified: ninRes.ok,
      reference: null,
      verifiedAt: null,
      message: "QoreID BVN or NIN verification failed.",
    };
  }

  const now = new Date().toISOString();
  return {
    configured: true,
    provider: "qoreid",
    status: "verified",
    bvnVerified: true,
    ninVerified: true,
    reference: `qoreid-${crypto.randomUUID()}`,
    verifiedAt: now,
    message: "BVN and NIN verified successfully.",
  };
}

export async function verifyGovernmentIdentity(
  input: KycVerificationInput
): Promise<KycVerificationResult> {
  const provider = detectKycProvider();
  if (provider === "none") {
    return {
      configured: false,
      provider: "none",
      status: "pending",
      bvnVerified: false,
      ninVerified: false,
      reference: null,
      verifiedAt: null,
      message:
        "Identity details saved. Live BVN/NIN verification will complete once a KYC API key (Dojah, Prembly, or QoreID) is configured.",
    };
  }

  try {
    if (provider === "dojah") return await verifyWithDojah(input);
    if (provider === "prembly") return await verifyWithPrembly(input);
    return await verifyWithQoreId(input);
  } catch (err) {
    console.error("KYC verification error:", err);
    return {
      configured: true,
      provider,
      status: "failed",
      bvnVerified: false,
      ninVerified: false,
      reference: null,
      verifiedAt: null,
      message: "Verification service is temporarily unavailable. Please try again.",
    };
  }
}
