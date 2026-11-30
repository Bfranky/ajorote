export type GroupStatus = "draft" | "drawn" | "active" | "completed";
export type ContributionStatus = "pending" | "paid" | "late";
export type PayoutStatus = "waiting" | "due" | "paid";
export type MemberRole = "admin" | "member";
export type KycStatus = "unverified" | "pending" | "verified" | "failed";

export interface UserRecord {
  id: string;
  fullName: string;
  phone: string;
  passwordHash: string;
  dateOfBirth: string | null;
  residentialAddress: string | null;
  stateOfResidence: string | null;
  bvnLast4: string | null;
  bvnHash: string | null;
  bvnVerified: boolean;
  ninLast4: string | null;
  ninHash: string | null;
  ninVerified: boolean;
  kycStatus: KycStatus;
  kycProvider: string | null;
  kycReference: string | null;
  kycVerifiedAt: string | null;
  createdAt: string;
}

export interface GroupRecord {
  id: string;
  name: string;
  amountKobo: number;
  size: number;
  startMonth: string; // YYYY-MM-DD
  status: GroupStatus;
  createdBy: string;
  drawnAt: string | null;
  createdAt: string;
}

export interface MemberRecord {
  id: string;
  groupId: string;
  userId: string | null;
  fullName: string;
  phone: string;
  role: MemberRole;
  position: number | null;
  createdAt: string;
}

export interface CycleRecord {
  id: string;
  groupId: string;
  cycleNo: number;
  dueDate: string; // YYYY-MM-DD
  payoutMemberId: string | null;
  payoutStatus: PayoutStatus;
  payoutDate: string | null;
}

export interface ContributionRecord {
  id: string;
  cycleId: string;
  memberId: string;
  amountKobo: number;
  status: ContributionStatus;
  paidAt: string | null;
  confirmedBy: string | null;
  reminderStage: number;
}

export interface LedgerEventRecord {
  id: number;
  groupId: string;
  actorId: string | null;
  actorName: string;
  kind: string;
  detail: Record<string, unknown>;
  createdAt: string;
}

export interface GroupOverview {
  group: GroupRecord;
  membership: MemberRecord;
  members: MemberRecord[];
  cycles: CycleRecord[];
  contributions: ContributionRecord[];
  ledgerEvents: LedgerEventRecord[];
}
