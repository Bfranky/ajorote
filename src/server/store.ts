import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { addMonthsToIsoMonth } from "@/lib/dates";
import {
  ContributionRecord,
  CycleRecord,
  GroupOverview,
  GroupRecord,
  LedgerEventRecord,
  MemberRecord,
  UserRecord,
} from "@/server/types";

interface StoreData {
  users: UserRecord[];
  groups: GroupRecord[];
  members: MemberRecord[];
  cycles: CycleRecord[];
  contributions: ContributionRecord[];
  ledgerEvents: LedgerEventRecord[];
  nextLedgerId: number;
}

const DATA_FILE = path.join(process.cwd(), ".ajo-data.json");

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(derived, "hex"));
}

function createSeedData(): StoreData {
  const now = new Date().toISOString();
  const adminId = crypto.randomUUID();
  const member2UserId = crypto.randomUUID();

  const users: UserRecord[] = [
    {
      id: adminId,
      fullName: "Adaeze Nwosu",
      phone: "08031234567",
      passwordHash: hashPassword("pilot1234"),
      createdAt: now,
    },
    {
      id: member2UserId,
      fullName: "Tunde Balogun",
      phone: "08059876543",
      passwordHash: hashPassword("pilot1234"),
      createdAt: now,
    },
  ];

  const groupId = crypto.randomUUID();
  const startMonth = new Date().toISOString().slice(0, 7) + "-01";

  const groups: GroupRecord[] = [
    {
      id: groupId,
      name: "Family Monthly Ajo",
      amountKobo: 1_000_000, // ₦10,000
      size: 4,
      startMonth,
      status: "active",
      createdBy: adminId,
      drawnAt: now,
      createdAt: now,
    },
  ];

  const m1Id = crypto.randomUUID();
  const m2Id = crypto.randomUUID();
  const m3Id = crypto.randomUUID();
  const m4Id = crypto.randomUUID();

  const members: MemberRecord[] = [
    {
      id: m1Id,
      groupId,
      userId: adminId,
      fullName: "Adaeze Nwosu",
      phone: "08031234567",
      role: "admin",
      position: 2,
      createdAt: now,
    },
    {
      id: m2Id,
      groupId,
      userId: member2UserId,
      fullName: "Tunde Balogun",
      phone: "08059876543",
      role: "member",
      position: 1,
      createdAt: now,
    },
    {
      id: m3Id,
      groupId,
      userId: null,
      fullName: "Chisom Eze",
      phone: "08091112233",
      role: "member",
      position: 3,
      createdAt: now,
    },
    {
      id: m4Id,
      groupId,
      userId: null,
      fullName: "Ibrahim Musa",
      phone: "08124445566",
      role: "member",
      position: 4,
      createdAt: now,
    },
  ];

  const ordered = [m2Id, m1Id, m3Id, m4Id];
  const cycles: CycleRecord[] = ordered.map((payoutMemberId, idx) => ({
    id: crypto.randomUUID(),
    groupId,
    cycleNo: idx + 1,
    dueDate: addMonthsToIsoMonth(startMonth, idx),
    payoutMemberId,
    payoutStatus: idx === 0 ? "due" : "waiting",
    payoutDate: null,
  }));

  const contributions: ContributionRecord[] = [];
  cycles.forEach((cycle, idx) => {
    members.forEach((m, mIdx) => {
      contributions.push({
        id: crypto.randomUUID(),
        cycleId: cycle.id,
        memberId: m.id,
        amountKobo: 1_000_000,
        status: idx === 0 && mIdx < 2 ? "paid" : "pending",
        paidAt: idx === 0 && mIdx < 2 ? now : null,
        confirmedBy: idx === 0 && mIdx < 2 ? adminId : null,
        reminderStage: 0,
      });
    });
  });

  const ledgerEvents: LedgerEventRecord[] = [
    {
      id: 1,
      groupId,
      actorId: adminId,
      actorName: "Adaeze Nwosu",
      kind: "group_created",
      detail: { name: "Family Monthly Ajo", amountKobo: 1_000_000, size: 4 },
      createdAt: now,
    },
    {
      id: 2,
      groupId,
      actorId: adminId,
      actorName: "Adaeze Nwosu",
      kind: "draw_completed",
      detail: { count: 4 },
      createdAt: now,
    },
    {
      id: 3,
      groupId,
      actorId: adminId,
      actorName: "Adaeze Nwosu",
      kind: "payment_confirmed",
      detail: { memberName: "Adaeze Nwosu", amountKobo: 1_000_000, cycleNo: 1 },
      createdAt: now,
    },
    {
      id: 4,
      groupId,
      actorId: adminId,
      actorName: "Adaeze Nwosu",
      kind: "payment_confirmed",
      detail: { memberName: "Tunde Balogun", amountKobo: 1_000_000, cycleNo: 1 },
      createdAt: now,
    },
  ];

  return {
    users,
    groups,
    members,
    cycles,
    contributions,
    ledgerEvents,
    nextLedgerId: 5,
  };
}

function readStore(): StoreData {
  if (!fs.existsSync(DATA_FILE)) {
    const seed = createSeedData();
    fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2), "utf8");
    return seed;
  }
  const raw = fs.readFileSync(DATA_FILE, "utf8");
  return JSON.parse(raw) as StoreData;
}

function writeStore(data: StoreData): void {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
}

function appendLedger(
  store: StoreData,
  params: {
    groupId: string;
    actorId: string | null;
    actorName: string;
    kind: string;
    detail: Record<string, unknown>;
  }
) {
  store.ledgerEvents.push({
    id: store.nextLedgerId++,
    groupId: params.groupId,
    actorId: params.actorId,
    actorName: params.actorName,
    kind: params.kind,
    detail: params.detail,
    createdAt: new Date().toISOString(),
  });
}

export function findUserByPhone(phone: string): UserRecord | null {
  const store = readStore();
  return store.users.find((u) => u.phone === phone) ?? null;
}

export function findUserById(userId: string): UserRecord | null {
  const store = readStore();
  return store.users.find((u) => u.id === userId) ?? null;
}

export function createUser(params: {
  fullName: string;
  phone: string;
  password: string;
}): UserRecord {
  const store = readStore();
  const existing = store.users.find((u) => u.phone === params.phone);
  if (existing) {
    throw new Error("A user with this phone number already exists.");
  }

  const user: UserRecord = {
    id: crypto.randomUUID(),
    fullName: params.fullName.trim(),
    phone: params.phone,
    passwordHash: hashPassword(params.password),
    createdAt: new Date().toISOString(),
  };
  store.users.push(user);

  // Link any existing group memberships with matching phone number
  store.members.forEach((m) => {
    if (m.phone === user.phone && !m.userId) {
      m.userId = user.id;
    }
  });

  writeStore(store);
  return user;
}

export function listGroupsForUser(user: UserRecord): Array<{
  group: GroupRecord;
  role: "admin" | "member";
  memberCount: number;
}> {
  const store = readStore();
  const userMemberships = store.members.filter(
    (m) => m.userId === user.id || m.phone === user.phone
  );

  return userMemberships
    .map((m) => {
      const group = store.groups.find((g) => g.id === m.groupId);
      if (!group) return null;
      const memberCount = store.members.filter((x) => x.groupId === group.id).length;
      return { group, role: m.role, memberCount };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => b.group.createdAt.localeCompare(a.group.createdAt));
}

export function createGroup(params: {
  user: UserRecord;
  name: string;
  amountKobo: number;
  size: number;
  startMonth: string;
}): GroupRecord {
  const store = readStore();
  const now = new Date().toISOString();
  const groupId = crypto.randomUUID();

  const group: GroupRecord = {
    id: groupId,
    name: params.name.trim(),
    amountKobo: params.amountKobo,
    size: params.size,
    startMonth: params.startMonth,
    status: "draft",
    createdBy: params.user.id,
    drawnAt: null,
    createdAt: now,
  };
  store.groups.push(group);

  const adminMember: MemberRecord = {
    id: crypto.randomUUID(),
    groupId,
    userId: params.user.id,
    fullName: params.user.fullName,
    phone: params.user.phone,
    role: "admin",
    position: null,
    createdAt: now,
  };
  store.members.push(adminMember);

  appendLedger(store, {
    groupId,
    actorId: params.user.id,
    actorName: params.user.fullName,
    kind: "group_created",
    detail: { name: group.name, amountKobo: group.amountKobo, size: group.size },
  });

  writeStore(store);
  return group;
}

export function getGroupOverview(
  groupId: string,
  user: UserRecord
): GroupOverview | null {
  const store = readStore();
  const group = store.groups.find((g) => g.id === groupId);
  if (!group) return null;

  const members = store.members.filter((m) => m.groupId === groupId);
  const membership = members.find(
    (m) => m.userId === user.id || m.phone === user.phone
  );
  if (!membership) return null;

  const cycles = store.cycles
    .filter((c) => c.groupId === groupId)
    .sort((a, b) => a.cycleNo - b.cycleNo);

  const cycleIds = new Set(cycles.map((c) => c.id));
  const contributions = store.contributions.filter((c) =>
    cycleIds.has(c.cycleId)
  );

  const ledgerEvents = store.ledgerEvents
    .filter((e) => e.groupId === groupId)
    .sort((a, b) => b.id - a.id);

  return {
    group,
    membership,
    members: [...members].sort(
      (a, b) => (a.position ?? 999) - (b.position ?? 999)
    ),
    cycles,
    contributions,
    ledgerEvents,
  };
}

export function addMemberToGroup(params: {
  groupId: string;
  actor: UserRecord;
  fullName: string;
  phone: string;
}): MemberRecord {
  const store = readStore();
  const group = store.groups.find((g) => g.id === params.groupId);
  if (!group) throw new Error("Group not found.");

  const actorMember = store.members.find(
    (m) =>
      m.groupId === params.groupId &&
      (m.userId === params.actor.id || m.phone === params.actor.phone)
  );
  if (!actorMember || actorMember.role !== "admin") {
    throw new Error("Only the group admin can add members.");
  }

  if (group.status !== "draft") {
    throw new Error("Cannot add members after the draw has been run.");
  }

  const existingMembers = store.members.filter((m) => m.groupId === params.groupId);
  if (existingMembers.length >= group.size) {
    throw new Error(`This group already has all ${group.size} members.`);
  }

  if (existingMembers.some((m) => m.phone === params.phone)) {
    throw new Error("This phone number is already in the group.");
  }

  const linkedUser = store.users.find((u) => u.phone === params.phone);
  const member: MemberRecord = {
    id: crypto.randomUUID(),
    groupId: params.groupId,
    userId: linkedUser?.id ?? null,
    fullName: params.fullName.trim(),
    phone: params.phone,
    role: "member",
    position: null,
    createdAt: new Date().toISOString(),
  };

  store.members.push(member);

  appendLedger(store, {
    groupId: params.groupId,
    actorId: params.actor.id,
    actorName: params.actor.fullName,
    kind: "member_added",
    detail: { memberName: member.fullName, phone: member.phone },
  });

  writeStore(store);
  return member;
}

export function runGroupDraw(params: {
  groupId: string;
  actor: UserRecord;
}): void {
  const store = readStore();
  const group = store.groups.find((g) => g.id === params.groupId);
  if (!group) throw new Error("Group not found.");

  const actorMember = store.members.find(
    (m) =>
      m.groupId === params.groupId &&
      (m.userId === params.actor.id || m.phone === params.actor.phone)
  );
  if (!actorMember || actorMember.role !== "admin") {
    throw new Error("Only the group admin can run the draw.");
  }

  if (group.status !== "draft") {
    throw new Error("The draw has already been run for this group.");
  }

  const groupMembers = store.members.filter((m) => m.groupId === params.groupId);
  if (groupMembers.length !== group.size) {
    throw new Error(
      `Add all ${group.size} members before running the draw (${groupMembers.length} added so far).`
    );
  }

  // Fisher-Yates shuffle using crypto.randomInt
  const shuffled = [...groupMembers];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  shuffled.forEach((member, idx) => {
    member.position = idx + 1;
  });

  group.status = "active";
  group.drawnAt = new Date().toISOString();

  // Generate N monthly cycles + contributions
  shuffled.forEach((payoutMember, idx) => {
    const cycleId = crypto.randomUUID();
    const cycle: CycleRecord = {
      id: cycleId,
      groupId: group.id,
      cycleNo: idx + 1,
      dueDate: addMonthsToIsoMonth(group.startMonth, idx),
      payoutMemberId: payoutMember.id,
      payoutStatus: idx === 0 ? "due" : "waiting",
      payoutDate: null,
    };
    store.cycles.push(cycle);

    groupMembers.forEach((m) => {
      store.contributions.push({
        id: crypto.randomUUID(),
        cycleId,
        memberId: m.id,
        amountKobo: group.amountKobo,
        status: "pending",
        paidAt: null,
        confirmedBy: null,
        reminderStage: 0,
      });
    });
  });

  appendLedger(store, {
    groupId: group.id,
    actorId: params.actor.id,
    actorName: params.actor.fullName,
    kind: "draw_completed",
    detail: { count: shuffled.length },
  });

  writeStore(store);
}

export function confirmContributionPayment(params: {
  groupId: string;
  contributionId: string;
  actor: UserRecord;
}): void {
  const store = readStore();
  const actorMember = store.members.find(
    (m) =>
      m.groupId === params.groupId &&
      (m.userId === params.actor.id || m.phone === params.actor.phone)
  );
  if (!actorMember || actorMember.role !== "admin") {
    throw new Error("Only the group admin can confirm payments.");
  }

  const contribution = store.contributions.find(
    (c) => c.id === params.contributionId
  );
  if (!contribution) throw new Error("Contribution not found.");

  const cycle = store.cycles.find(
    (c) => c.id === contribution.cycleId && c.groupId === params.groupId
  );
  if (!cycle) throw new Error("Cycle not found.");

  if (contribution.status === "paid") return;

  const member = store.members.find((m) => m.id === contribution.memberId);
  contribution.status = "paid";
  contribution.paidAt = new Date().toISOString();
  contribution.confirmedBy = params.actor.id;

  appendLedger(store, {
    groupId: params.groupId,
    actorId: params.actor.id,
    actorName: params.actor.fullName,
    kind: "payment_confirmed",
    detail: {
      memberName: member?.fullName ?? "Member",
      amountKobo: contribution.amountKobo,
      cycleNo: cycle.cycleNo,
    },
  });

  writeStore(store);
}

export function markContributionLate(params: {
  groupId: string;
  contributionId: string;
  actor: UserRecord;
}): void {
  const store = readStore();
  const actorMember = store.members.find(
    (m) =>
      m.groupId === params.groupId &&
      (m.userId === params.actor.id || m.phone === params.actor.phone)
  );
  if (!actorMember || actorMember.role !== "admin") {
    throw new Error("Only the group admin can update payment status.");
  }

  const contribution = store.contributions.find(
    (c) => c.id === params.contributionId
  );
  if (!contribution) throw new Error("Contribution not found.");
  if (contribution.status === "paid") return;

  const cycle = store.cycles.find(
    (c) => c.id === contribution.cycleId && c.groupId === params.groupId
  );
  if (!cycle) throw new Error("Cycle not found.");

  const member = store.members.find((m) => m.id === contribution.memberId);
  contribution.status = "late";

  appendLedger(store, {
    groupId: params.groupId,
    actorId: params.actor.id,
    actorName: params.actor.fullName,
    kind: "contribution_marked_late",
    detail: {
      memberName: member?.fullName ?? "Member",
      cycleNo: cycle.cycleNo,
    },
  });

  writeStore(store);
}

export function confirmCyclePayout(params: {
  groupId: string;
  cycleId: string;
  actor: UserRecord;
}): void {
  const store = readStore();
  const group = store.groups.find((g) => g.id === params.groupId);
  if (!group) throw new Error("Group not found.");

  const actorMember = store.members.find(
    (m) =>
      m.groupId === params.groupId &&
      (m.userId === params.actor.id || m.phone === params.actor.phone)
  );
  if (!actorMember || actorMember.role !== "admin") {
    throw new Error("Only the group admin can confirm payouts.");
  }

  const cycle = store.cycles.find(
    (c) => c.id === params.cycleId && c.groupId === params.groupId
  );
  if (!cycle) throw new Error("Cycle not found.");
  if (cycle.payoutStatus === "paid") return;

  const cycleContribs = store.contributions.filter((c) => c.cycleId === cycle.id);
  const unpaidCount = cycleContribs.filter((c) => c.status !== "paid").length;
  if (unpaidCount > 0) {
    throw new Error(`Confirm all ${unpaidCount} remaining payments before paying out.`);
  }

  const recipient = store.members.find((m) => m.id === cycle.payoutMemberId);
  const payoutTotal = group.amountKobo * group.size;

  cycle.payoutStatus = "paid";
  cycle.payoutDate = new Date().toISOString().slice(0, 10);

  // Advance next cycle to "due" or complete group
  const nextCycle = store.cycles.find(
    (c) => c.groupId === group.id && c.cycleNo === cycle.cycleNo + 1
  );
  if (nextCycle && nextCycle.payoutStatus === "waiting") {
    nextCycle.payoutStatus = "due";
  } else if (!nextCycle) {
    group.status = "completed";
  }

  appendLedger(store, {
    groupId: params.groupId,
    actorId: params.actor.id,
    actorName: params.actor.fullName,
    kind: "payout_confirmed",
    detail: {
      memberName: recipient?.fullName ?? "Member",
      amountKobo: payoutTotal,
      cycleNo: cycle.cycleNo,
    },
  });

  writeStore(store);
}

export function getDueReminders(): Array<{
  contributionId: string;
  groupId: string;
  groupName: string;
  cycleNo: number;
  memberName: string;
  phone: string;
  amountKobo: number;
  dueDate: string;
  stage: number;
}> {
  const store = readStore();
  const today = new Date();
  const todayUtc = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate()
  );

  const results: Array<{
    contributionId: string;
    groupId: string;
    groupName: string;
    cycleNo: number;
    memberName: string;
    phone: string;
    amountKobo: number;
    dueDate: string;
    stage: number;
  }> = [];

  for (const contrib of store.contributions) {
    if (contrib.status === "paid") continue;
    const cycle = store.cycles.find((c) => c.id === contrib.cycleId);
    if (!cycle) continue;
    const group = store.groups.find((g) => g.id === cycle.groupId);
    if (!group || group.status !== "active") continue;
    const member = store.members.find((m) => m.id === contrib.memberId);
    if (!member) continue;

    const [y, m, d] = cycle.dueDate.split("-").map(Number);
    const dueUtc = Date.UTC(y, m - 1, d);
    const diffDays = Math.round((dueUtc - todayUtc) / 86_400_000);

    let targetStage = 0;
    if (diffDays <= 3 && diffDays > 0) targetStage = 1; // due in 3 days
    else if (diffDays === 0) targetStage = 2; // due today
    else if (diffDays < 0) targetStage = 3; // overdue

    if (targetStage > contrib.reminderStage) {
      results.push({
        contributionId: contrib.id,
        groupId: group.id,
        groupName: group.name,
        cycleNo: cycle.cycleNo,
        memberName: member.fullName,
        phone: member.phone,
        amountKobo: contrib.amountKobo,
        dueDate: cycle.dueDate,
        stage: targetStage,
      });
    }
  }

  return results;
}

export function markReminderSent(params: {
  contributionId: string;
  groupId: string;
  memberName: string;
  cycleNo: number;
  stage: number;
}): void {
  const store = readStore();
  const contrib = store.contributions.find((c) => c.id === params.contributionId);
  if (!contrib) return;

  contrib.reminderStage = params.stage;
  if (params.stage === 3 && contrib.status === "pending") {
    contrib.status = "late";
  }

  appendLedger(store, {
    groupId: params.groupId,
    actorId: null,
    actorName: "System",
    kind: "reminder_sent",
    detail: {
      memberName: params.memberName,
      cycleNo: params.cycleNo,
      stage: params.stage,
    },
  });

  writeStore(store);
}
