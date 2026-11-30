import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { and, asc, desc, eq, inArray, or } from "drizzle-orm";
import { addMonthsToIsoMonth } from "@/lib/dates";
import { getDb, isDatabaseConfigured } from "@/server/db";
import {
  contributions,
  cycles,
  groups,
  ledgerEvents,
  members,
  users,
} from "@/server/db/schema";
import {
  ContributionRecord,
  CycleRecord,
  GroupOverview,
  GroupRecord,
  KycStatus,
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

const DATA_FILE = process.env.VERCEL
  ? path.join(os.tmpdir(), ".ajo-data.json")
  : path.join(process.cwd(), ".ajo-data.json");

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(
    Buffer.from(hash, "hex"),
    Buffer.from(derived, "hex")
  );
}

function createEmptyStore(): StoreData {
  return {
    users: [],
    groups: [],
    members: [],
    cycles: [],
    contributions: [],
    ledgerEvents: [],
    nextLedgerId: 1,
  };
}

function readStore(): StoreData {
  if (!fs.existsSync(DATA_FILE)) {
    const empty = createEmptyStore();
    fs.writeFileSync(DATA_FILE, JSON.stringify(empty, null, 2), "utf8");
    return empty;
  }
  const raw = fs.readFileSync(DATA_FILE, "utf8");
  return JSON.parse(raw) as StoreData;
}

function writeStore(data: StoreData): void {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
}

function mapDbUser(row: typeof users.$inferSelect): UserRecord {
  return {
    id: row.id,
    fullName: row.fullName,
    phone: row.phone,
    passwordHash: row.passwordHash ?? "",
    dateOfBirth: row.dateOfBirth ? String(row.dateOfBirth) : null,
    residentialAddress: row.residentialAddress ?? null,
    stateOfResidence: row.stateOfResidence ?? null,
    bvnLast4: row.bvnLast4 ?? null,
    bvnHash: row.bvnHash ?? null,
    bvnVerified: row.bvnVerified,
    ninLast4: row.ninLast4 ?? null,
    ninHash: row.ninHash ?? null,
    ninVerified: row.ninVerified,
    kycStatus: row.kycStatus,
    kycProvider: row.kycProvider ?? null,
    kycReference: row.kycReference ?? null,
    kycVerifiedAt: row.kycVerifiedAt ? row.kycVerifiedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapDbGroup(row: typeof groups.$inferSelect): GroupRecord {
  return {
    id: row.id,
    name: row.name,
    amountKobo: row.amountKobo,
    size: row.size,
    startMonth: String(row.startMonth),
    status: row.status,
    createdBy: row.createdBy,
    drawnAt: row.drawnAt ? row.drawnAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapDbMember(row: typeof members.$inferSelect): MemberRecord {
  return {
    id: row.id,
    groupId: row.groupId,
    userId: row.userId ?? null,
    fullName: row.fullName,
    phone: row.phone,
    role: row.role,
    position: row.position ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapDbCycle(row: typeof cycles.$inferSelect): CycleRecord {
  return {
    id: row.id,
    groupId: row.groupId,
    cycleNo: row.cycleNo,
    dueDate: String(row.dueDate),
    payoutMemberId: row.payoutMemberId ?? null,
    payoutStatus: row.payoutStatus,
    payoutDate: row.payoutDate ? String(row.payoutDate) : null,
  };
}

function mapDbContribution(
  row: typeof contributions.$inferSelect
): ContributionRecord {
  return {
    id: row.id,
    cycleId: row.cycleId,
    memberId: row.memberId,
    amountKobo: row.amountKobo,
    status: row.status,
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    confirmedBy: row.confirmedBy ?? null,
    reminderStage: row.reminderStage,
  };
}

function appendLedgerLocal(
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

export async function findUserByPhone(
  phone: string
): Promise<UserRecord | null> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.phone, phone))
      .limit(1);
    return row ? mapDbUser(row) : null;
  }
  const store = readStore();
  return store.users.find((u) => u.phone === phone) ?? null;
}

export async function findUserById(
  userId: string
): Promise<UserRecord | null> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    return row ? mapDbUser(row) : null;
  }
  const store = readStore();
  return store.users.find((u) => u.id === userId) ?? null;
}

export async function createUser(params: {
  fullName: string;
  phone: string;
  password: string;
  dateOfBirth?: string | null;
  residentialAddress?: string | null;
  stateOfResidence?: string | null;
  bvnLast4?: string | null;
  bvnHash?: string | null;
  bvnVerified?: boolean;
  ninLast4?: string | null;
  ninHash?: string | null;
  ninVerified?: boolean;
  kycStatus?: KycStatus;
  kycProvider?: string | null;
  kycReference?: string | null;
  kycVerifiedAt?: string | null;
}): Promise<UserRecord> {
  const passwordHash = hashPassword(params.password);

  if (isDatabaseConfigured()) {
    const db = getDb();
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.phone, params.phone))
      .limit(1);
    if (existing) {
      throw new Error("A user with this phone number already exists.");
    }

    const [created] = await db
      .insert(users)
      .values({
        fullName: params.fullName.trim(),
        phone: params.phone,
        passwordHash,
        dateOfBirth: params.dateOfBirth ?? null,
        residentialAddress: params.residentialAddress ?? null,
        stateOfResidence: params.stateOfResidence ?? null,
        bvnLast4: params.bvnLast4 ?? null,
        bvnHash: params.bvnHash ?? null,
        bvnVerified: params.bvnVerified ?? false,
        ninLast4: params.ninLast4 ?? null,
        ninHash: params.ninHash ?? null,
        ninVerified: params.ninVerified ?? false,
        kycStatus: params.kycStatus ?? "unverified",
        kycProvider: params.kycProvider ?? null,
        kycReference: params.kycReference ?? null,
        kycVerifiedAt: params.kycVerifiedAt
          ? new Date(params.kycVerifiedAt)
          : null,
      })
      .returning();

    await db
      .update(members)
      .set({ userId: created.id })
      .where(eq(members.phone, created.phone));

    return mapDbUser(created);
  }

  const store = readStore();
  const existing = store.users.find((u) => u.phone === params.phone);
  if (existing) {
    throw new Error("A user with this phone number already exists.");
  }

  const user: UserRecord = {
    id: crypto.randomUUID(),
    fullName: params.fullName.trim(),
    phone: params.phone,
    passwordHash,
    dateOfBirth: params.dateOfBirth ?? null,
    residentialAddress: params.residentialAddress ?? null,
    stateOfResidence: params.stateOfResidence ?? null,
    bvnLast4: params.bvnLast4 ?? null,
    bvnHash: params.bvnHash ?? null,
    bvnVerified: params.bvnVerified ?? false,
    ninLast4: params.ninLast4 ?? null,
    ninHash: params.ninHash ?? null,
    ninVerified: params.ninVerified ?? false,
    kycStatus: params.kycStatus ?? "unverified",
    kycProvider: params.kycProvider ?? null,
    kycReference: params.kycReference ?? null,
    kycVerifiedAt: params.kycVerifiedAt ?? null,
    createdAt: new Date().toISOString(),
  };
  store.users.push(user);

  store.members.forEach((m) => {
    if (m.phone === user.phone && !m.userId) {
      m.userId = user.id;
    }
  });

  writeStore(store);
  return user;
}

export async function updateUserKyc(params: {
  userId: string;
  fullName: string;
  dateOfBirth: string;
  residentialAddress: string | null;
  stateOfResidence: string | null;
  bvnLast4: string;
  bvnHash: string;
  bvnVerified: boolean;
  ninLast4: string;
  ninHash: string;
  ninVerified: boolean;
  kycStatus: KycStatus;
  kycProvider: string | null;
  kycReference: string | null;
  kycVerifiedAt: string | null;
}): Promise<UserRecord> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [updated] = await db
      .update(users)
      .set({
        fullName: params.fullName.trim(),
        dateOfBirth: params.dateOfBirth,
        residentialAddress: params.residentialAddress,
        stateOfResidence: params.stateOfResidence,
        bvnLast4: params.bvnLast4,
        bvnHash: params.bvnHash,
        bvnVerified: params.bvnVerified,
        ninLast4: params.ninLast4,
        ninHash: params.ninHash,
        ninVerified: params.ninVerified,
        kycStatus: params.kycStatus,
        kycProvider: params.kycProvider,
        kycReference: params.kycReference,
        kycVerifiedAt: params.kycVerifiedAt
          ? new Date(params.kycVerifiedAt)
          : null,
      })
      .where(eq(users.id, params.userId))
      .returning();

    if (!updated) throw new Error("User not found.");
    return mapDbUser(updated);
  }

  const store = readStore();
  const user = store.users.find((u) => u.id === params.userId);
  if (!user) throw new Error("User not found.");

  user.fullName = params.fullName.trim();
  user.dateOfBirth = params.dateOfBirth;
  user.residentialAddress = params.residentialAddress;
  user.stateOfResidence = params.stateOfResidence;
  user.bvnLast4 = params.bvnLast4;
  user.bvnHash = params.bvnHash;
  user.bvnVerified = params.bvnVerified;
  user.ninLast4 = params.ninLast4;
  user.ninHash = params.ninHash;
  user.ninVerified = params.ninVerified;
  user.kycStatus = params.kycStatus;
  user.kycProvider = params.kycProvider;
  user.kycReference = params.kycReference;
  user.kycVerifiedAt = params.kycVerifiedAt;

  writeStore(store);
  return user;
}

export async function listGroupsForUser(user: UserRecord): Promise<
  Array<{
    group: GroupRecord;
    role: "admin" | "member";
    memberCount: number;
  }>
> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const userMemberships = await db
      .select()
      .from(members)
      .where(or(eq(members.userId, user.id), eq(members.phone, user.phone)));

    if (userMemberships.length === 0) return [];

    const groupIds = Array.from(new Set(userMemberships.map((m) => m.groupId)));
    const groupRows = await db
      .select()
      .from(groups)
      .where(inArray(groups.id, groupIds))
      .orderBy(desc(groups.createdAt));

    const allGroupMembers = await db
      .select({ id: members.id, groupId: members.groupId })
      .from(members)
      .where(inArray(members.groupId, groupIds));

    const countMap = new Map<string, number>();
    for (const m of allGroupMembers) {
      countMap.set(m.groupId, (countMap.get(m.groupId) ?? 0) + 1);
    }

    const membershipMap = new Map<string, (typeof userMemberships)[number]>();
    for (const m of userMemberships) {
      membershipMap.set(m.groupId, m);
    }

    return groupRows
      .map((g) => {
        const mem = membershipMap.get(g.id);
        if (!mem) return null;
        return {
          group: mapDbGroup(g),
          role: mem.role,
          memberCount: countMap.get(g.id) ?? 0,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }

  const store = readStore();
  const userMemberships = store.members.filter(
    (m) => m.userId === user.id || m.phone === user.phone
  );

  return userMemberships
    .map((m) => {
      const group = store.groups.find((g) => g.id === m.groupId);
      if (!group) return null;
      const memberCount = store.members.filter(
        (x) => x.groupId === group.id
      ).length;
      return { group, role: m.role, memberCount };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => b.group.createdAt.localeCompare(a.group.createdAt));
}

export async function createGroup(params: {
  user: UserRecord;
  name: string;
  amountKobo: number;
  size: number;
  startMonth: string;
}): Promise<GroupRecord> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [group] = await db
      .insert(groups)
      .values({
        name: params.name.trim(),
        amountKobo: params.amountKobo,
        size: params.size,
        startMonth: params.startMonth,
        status: "draft",
        createdBy: params.user.id,
      })
      .returning();

    await db.insert(members).values({
      groupId: group.id,
      userId: params.user.id,
      fullName: params.user.fullName,
      phone: params.user.phone,
      role: "admin",
      position: null,
    });

    await db.insert(ledgerEvents).values({
      groupId: group.id,
      actorId: params.user.id,
      kind: "group_created",
      detail: {
        name: group.name,
        amountKobo: group.amountKobo,
        size: group.size,
      },
    });

    return mapDbGroup(group);
  }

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

  appendLedgerLocal(store, {
    groupId,
    actorId: params.user.id,
    actorName: params.user.fullName,
    kind: "group_created",
    detail: { name: group.name, amountKobo: group.amountKobo, size: group.size },
  });

  writeStore(store);
  return group;
}

export async function getGroupOverview(
  groupId: string,
  user: UserRecord
): Promise<GroupOverview | null> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [groupRow] = await db
      .select()
      .from(groups)
      .where(eq(groups.id, groupId))
      .limit(1);
    if (!groupRow) return null;

    const memberRows = await db
      .select()
      .from(members)
      .where(eq(members.groupId, groupId));

    const membershipRow = memberRows.find(
      (m) => m.userId === user.id || m.phone === user.phone
    );
    if (!membershipRow) return null;

    const cycleRows = await db
      .select()
      .from(cycles)
      .where(eq(cycles.groupId, groupId))
      .orderBy(asc(cycles.cycleNo));

    const cycleIds = cycleRows.map((c) => c.id);
    const contribRows =
      cycleIds.length > 0
        ? await db
            .select()
            .from(contributions)
            .where(inArray(contributions.cycleId, cycleIds))
        : [];

    const eventRows = await db
      .select({
        id: ledgerEvents.id,
        groupId: ledgerEvents.groupId,
        actorId: ledgerEvents.actorId,
        kind: ledgerEvents.kind,
        detail: ledgerEvents.detail,
        createdAt: ledgerEvents.createdAt,
        actorName: users.fullName,
      })
      .from(ledgerEvents)
      .leftJoin(users, eq(ledgerEvents.actorId, users.id))
      .where(eq(ledgerEvents.groupId, groupId))
      .orderBy(desc(ledgerEvents.id));

    return {
      group: mapDbGroup(groupRow),
      membership: mapDbMember(membershipRow),
      members: memberRows
        .map(mapDbMember)
        .sort((a, b) => (a.position ?? 999) - (b.position ?? 999)),
      cycles: cycleRows.map(mapDbCycle),
      contributions: contribRows.map(mapDbContribution),
      ledgerEvents: eventRows.map((e) => ({
        id: e.id,
        groupId: e.groupId,
        actorId: e.actorId ?? null,
        actorName: e.actorName ?? "System",
        kind: e.kind,
        detail: e.detail ?? {},
        createdAt: e.createdAt.toISOString(),
      })),
    };
  }

  const store = readStore();
  const group = store.groups.find((g) => g.id === groupId);
  if (!group) return null;

  const groupMembers = store.members.filter((m) => m.groupId === groupId);
  const membership = groupMembers.find(
    (m) => m.userId === user.id || m.phone === user.phone
  );
  if (!membership) return null;

  const groupCycles = store.cycles
    .filter((c) => c.groupId === groupId)
    .sort((a, b) => a.cycleNo - b.cycleNo);

  const cycleIds = new Set(groupCycles.map((c) => c.id));
  const groupContributions = store.contributions.filter((c) =>
    cycleIds.has(c.cycleId)
  );

  const groupEvents = store.ledgerEvents
    .filter((e) => e.groupId === groupId)
    .sort((a, b) => b.id - a.id);

  return {
    group,
    membership,
    members: [...groupMembers].sort(
      (a, b) => (a.position ?? 999) - (b.position ?? 999)
    ),
    cycles: groupCycles,
    contributions: groupContributions,
    ledgerEvents: groupEvents,
  };
}

export async function addMemberToGroup(params: {
  groupId: string;
  actor: UserRecord;
  fullName: string;
  phone: string;
}): Promise<MemberRecord> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [group] = await db
      .select()
      .from(groups)
      .where(eq(groups.id, params.groupId))
      .limit(1);
    if (!group) throw new Error("Group not found.");

    const existingMembers = await db
      .select()
      .from(members)
      .where(eq(members.groupId, params.groupId));

    const actorMember = existingMembers.find(
      (m) => m.userId === params.actor.id || m.phone === params.actor.phone
    );
    if (!actorMember || actorMember.role !== "admin") {
      throw new Error("Only the group admin can add members.");
    }
    if (group.status !== "draft") {
      throw new Error("Cannot add members after the draw has been run.");
    }
    if (existingMembers.length >= group.size) {
      throw new Error(`This group already has all ${group.size} members.`);
    }
    if (existingMembers.some((m) => m.phone === params.phone)) {
      throw new Error("This phone number is already in the group.");
    }

    const [linkedUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.phone, params.phone))
      .limit(1);

    const [created] = await db
      .insert(members)
      .values({
        groupId: params.groupId,
        userId: linkedUser?.id ?? null,
        fullName: params.fullName.trim(),
        phone: params.phone,
        role: "member",
        position: null,
      })
      .returning();

    await db.insert(ledgerEvents).values({
      groupId: params.groupId,
      actorId: params.actor.id,
      kind: "member_added",
      detail: { memberName: created.fullName, phone: created.phone },
    });

    return mapDbMember(created);
  }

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

  const existingMembers = store.members.filter(
    (m) => m.groupId === params.groupId
  );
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

  appendLedgerLocal(store, {
    groupId: params.groupId,
    actorId: params.actor.id,
    actorName: params.actor.fullName,
    kind: "member_added",
    detail: { memberName: member.fullName, phone: member.phone },
  });

  writeStore(store);
  return member;
}

export async function runGroupDraw(params: {
  groupId: string;
  actor: UserRecord;
}): Promise<void> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [group] = await db
      .select()
      .from(groups)
      .where(eq(groups.id, params.groupId))
      .limit(1);
    if (!group) throw new Error("Group not found.");

    const groupMembers = await db
      .select()
      .from(members)
      .where(eq(members.groupId, params.groupId));

    const actorMember = groupMembers.find(
      (m) => m.userId === params.actor.id || m.phone === params.actor.phone
    );
    if (!actorMember || actorMember.role !== "admin") {
      throw new Error("Only the group admin can run the draw.");
    }
    if (group.status !== "draft") {
      throw new Error("The draw has already been run for this group.");
    }
    if (groupMembers.length !== group.size) {
      throw new Error(
        `Add all ${group.size} members before running the draw (${groupMembers.length} added so far).`
      );
    }

    const shuffled = [...groupMembers];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = crypto.randomInt(0, i + 1);
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    for (let idx = 0; idx < shuffled.length; idx += 1) {
      await db
        .update(members)
        .set({ position: idx + 1 })
        .where(eq(members.id, shuffled[idx].id));
    }

    await db
      .update(groups)
      .set({ status: "active", drawnAt: new Date() })
      .where(eq(groups.id, group.id));

    for (let idx = 0; idx < shuffled.length; idx += 1) {
      const payoutMember = shuffled[idx];
      const [cycle] = await db
        .insert(cycles)
        .values({
          groupId: group.id,
          cycleNo: idx + 1,
          dueDate: addMonthsToIsoMonth(String(group.startMonth), idx),
          payoutMemberId: payoutMember.id,
          payoutStatus: idx === 0 ? "due" : "waiting",
        })
        .returning();

      await db.insert(contributions).values(
        groupMembers.map((m) => ({
          cycleId: cycle.id,
          memberId: m.id,
          amountKobo: group.amountKobo,
          status: "pending" as const,
          reminderStage: 0,
        }))
      );
    }

    await db.insert(ledgerEvents).values({
      groupId: group.id,
      actorId: params.actor.id,
      kind: "draw_completed",
      detail: { count: shuffled.length },
    });
    return;
  }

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

  const groupMembers = store.members.filter(
    (m) => m.groupId === params.groupId
  );
  if (groupMembers.length !== group.size) {
    throw new Error(
      `Add all ${group.size} members before running the draw (${groupMembers.length} added so far).`
    );
  }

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

  appendLedgerLocal(store, {
    groupId: group.id,
    actorId: params.actor.id,
    actorName: params.actor.fullName,
    kind: "draw_completed",
    detail: { count: shuffled.length },
  });

  writeStore(store);
}

export async function confirmContributionPayment(params: {
  groupId: string;
  contributionId: string;
  actor: UserRecord;
}): Promise<void> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const groupMembers = await db
      .select()
      .from(members)
      .where(eq(members.groupId, params.groupId));
    const actorMember = groupMembers.find(
      (m) => m.userId === params.actor.id || m.phone === params.actor.phone
    );
    if (!actorMember || actorMember.role !== "admin") {
      throw new Error("Only the group admin can confirm payments.");
    }

    const [contribution] = await db
      .select()
      .from(contributions)
      .where(eq(contributions.id, params.contributionId))
      .limit(1);
    if (!contribution) throw new Error("Contribution not found.");

    const [cycle] = await db
      .select()
      .from(cycles)
      .where(
        and(eq(cycles.id, contribution.cycleId), eq(cycles.groupId, params.groupId))
      )
      .limit(1);
    if (!cycle) throw new Error("Cycle not found.");
    if (contribution.status === "paid") return;

    const member = groupMembers.find((m) => m.id === contribution.memberId);

    await db
      .update(contributions)
      .set({
        status: "paid",
        paidAt: new Date(),
        confirmedBy: params.actor.id,
      })
      .where(eq(contributions.id, contribution.id));

    await db.insert(ledgerEvents).values({
      groupId: params.groupId,
      actorId: params.actor.id,
      kind: "payment_confirmed",
      detail: {
        memberName: member?.fullName ?? "Member",
        amountKobo: contribution.amountKobo,
        cycleNo: cycle.cycleNo,
      },
    });
    return;
  }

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

  appendLedgerLocal(store, {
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

export async function markContributionLate(params: {
  groupId: string;
  contributionId: string;
  actor: UserRecord;
}): Promise<void> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const groupMembers = await db
      .select()
      .from(members)
      .where(eq(members.groupId, params.groupId));
    const actorMember = groupMembers.find(
      (m) => m.userId === params.actor.id || m.phone === params.actor.phone
    );
    if (!actorMember || actorMember.role !== "admin") {
      throw new Error("Only the group admin can update payment status.");
    }

    const [contribution] = await db
      .select()
      .from(contributions)
      .where(eq(contributions.id, params.contributionId))
      .limit(1);
    if (!contribution) throw new Error("Contribution not found.");
    if (contribution.status === "paid") return;

    const [cycle] = await db
      .select()
      .from(cycles)
      .where(
        and(eq(cycles.id, contribution.cycleId), eq(cycles.groupId, params.groupId))
      )
      .limit(1);
    if (!cycle) throw new Error("Cycle not found.");

    const member = groupMembers.find((m) => m.id === contribution.memberId);

    await db
      .update(contributions)
      .set({ status: "late" })
      .where(eq(contributions.id, contribution.id));

    await db.insert(ledgerEvents).values({
      groupId: params.groupId,
      actorId: params.actor.id,
      kind: "contribution_marked_late",
      detail: {
        memberName: member?.fullName ?? "Member",
        cycleNo: cycle.cycleNo,
      },
    });
    return;
  }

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

  appendLedgerLocal(store, {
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

export async function confirmCyclePayout(params: {
  groupId: string;
  cycleId: string;
  actor: UserRecord;
}): Promise<void> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [group] = await db
      .select()
      .from(groups)
      .where(eq(groups.id, params.groupId))
      .limit(1);
    if (!group) throw new Error("Group not found.");

    const groupMembers = await db
      .select()
      .from(members)
      .where(eq(members.groupId, params.groupId));
    const actorMember = groupMembers.find(
      (m) => m.userId === params.actor.id || m.phone === params.actor.phone
    );
    if (!actorMember || actorMember.role !== "admin") {
      throw new Error("Only the group admin can confirm payouts.");
    }

    const [cycle] = await db
      .select()
      .from(cycles)
      .where(
        and(eq(cycles.id, params.cycleId), eq(cycles.groupId, params.groupId))
      )
      .limit(1);
    if (!cycle) throw new Error("Cycle not found.");
    if (cycle.payoutStatus === "paid") return;

    const cycleContribs = await db
      .select()
      .from(contributions)
      .where(eq(contributions.cycleId, cycle.id));
    const unpaidCount = cycleContribs.filter((c) => c.status !== "paid").length;
    if (unpaidCount > 0) {
      throw new Error(
        `Confirm all ${unpaidCount} remaining payments before paying out.`
      );
    }

    const recipient = groupMembers.find((m) => m.id === cycle.payoutMemberId);
    const payoutTotal = group.amountKobo * group.size;

    await db
      .update(cycles)
      .set({
        payoutStatus: "paid",
        payoutDate: new Date().toISOString().slice(0, 10),
      })
      .where(eq(cycles.id, cycle.id));

    const [nextCycle] = await db
      .select()
      .from(cycles)
      .where(
        and(
          eq(cycles.groupId, group.id),
          eq(cycles.cycleNo, cycle.cycleNo + 1)
        )
      )
      .limit(1);

    if (nextCycle && nextCycle.payoutStatus === "waiting") {
      await db
        .update(cycles)
        .set({ payoutStatus: "due" })
        .where(eq(cycles.id, nextCycle.id));
    } else if (!nextCycle) {
      await db
        .update(groups)
        .set({ status: "completed" })
        .where(eq(groups.id, group.id));
    }

    await db.insert(ledgerEvents).values({
      groupId: params.groupId,
      actorId: params.actor.id,
      kind: "payout_confirmed",
      detail: {
        memberName: recipient?.fullName ?? "Member",
        amountKobo: payoutTotal,
        cycleNo: cycle.cycleNo,
      },
    });
    return;
  }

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

  const cycleContribs = store.contributions.filter(
    (c) => c.cycleId === cycle.id
  );
  const unpaidCount = cycleContribs.filter((c) => c.status !== "paid").length;
  if (unpaidCount > 0) {
    throw new Error(
      `Confirm all ${unpaidCount} remaining payments before paying out.`
    );
  }

  const recipient = store.members.find((m) => m.id === cycle.payoutMemberId);
  const payoutTotal = group.amountKobo * group.size;

  cycle.payoutStatus = "paid";
  cycle.payoutDate = new Date().toISOString().slice(0, 10);

  const nextCycle = store.cycles.find(
    (c) => c.groupId === group.id && c.cycleNo === cycle.cycleNo + 1
  );
  if (nextCycle && nextCycle.payoutStatus === "waiting") {
    nextCycle.payoutStatus = "due";
  } else if (!nextCycle) {
    group.status = "completed";
  }

  appendLedgerLocal(store, {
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

export async function getDueReminders(): Promise<
  Array<{
    contributionId: string;
    groupId: string;
    groupName: string;
    cycleNo: number;
    memberName: string;
    phone: string;
    amountKobo: number;
    dueDate: string;
    stage: number;
  }>
> {
  const today = new Date();
  const todayUtc = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate()
  );

  const computeTargetStage = (dueDate: string): number => {
    const [y, m, d] = dueDate.split("-").map(Number);
    const dueUtc = Date.UTC(y, m - 1, d);
    const diffDays = Math.round((dueUtc - todayUtc) / 86_400_000);
    if (diffDays <= 3 && diffDays > 0) return 1;
    if (diffDays === 0) return 2;
    if (diffDays < 0) return 3;
    return 0;
  };

  if (isDatabaseConfigured()) {
    const db = getDb();
    const activeGroups = await db
      .select()
      .from(groups)
      .where(eq(groups.status, "active"));
    if (activeGroups.length === 0) return [];

    const groupMap = new Map(activeGroups.map((g) => [g.id, g]));
    const groupIds = activeGroups.map((g) => g.id);

    const cycleRows = await db
      .select()
      .from(cycles)
      .where(inArray(cycles.groupId, groupIds));
    if (cycleRows.length === 0) return [];

    const cycleMap = new Map(cycleRows.map((c) => [c.id, c]));
    const cycleIds = cycleRows.map((c) => c.id);

    const memberRows = await db
      .select()
      .from(members)
      .where(inArray(members.groupId, groupIds));
    const memberMap = new Map(memberRows.map((m) => [m.id, m]));

    const pendingContribs = await db
      .select()
      .from(contributions)
      .where(
        and(
          inArray(contributions.cycleId, cycleIds),
          inArray(contributions.status, ["pending", "late"])
        )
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

    for (const contrib of pendingContribs) {
      const cycle = cycleMap.get(contrib.cycleId);
      if (!cycle) continue;
      const group = groupMap.get(cycle.groupId);
      if (!group) continue;
      const member = memberMap.get(contrib.memberId);
      if (!member) continue;

      const dueDate = String(cycle.dueDate);
      const targetStage = computeTargetStage(dueDate);
      if (targetStage > contrib.reminderStage) {
        results.push({
          contributionId: contrib.id,
          groupId: group.id,
          groupName: group.name,
          cycleNo: cycle.cycleNo,
          memberName: member.fullName,
          phone: member.phone,
          amountKobo: contrib.amountKobo,
          dueDate,
          stage: targetStage,
        });
      }
    }
    return results;
  }

  const store = readStore();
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

    const targetStage = computeTargetStage(cycle.dueDate);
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

export async function markReminderSent(params: {
  contributionId: string;
  groupId: string;
  memberName: string;
  cycleNo: number;
  stage: number;
}): Promise<void> {
  if (isDatabaseConfigured()) {
    const db = getDb();
    const [contrib] = await db
      .select()
      .from(contributions)
      .where(eq(contributions.id, params.contributionId))
      .limit(1);
    if (!contrib) return;

    await db
      .update(contributions)
      .set({
        reminderStage: params.stage,
        status:
          params.stage === 3 && contrib.status === "pending"
            ? "late"
            : contrib.status,
      })
      .where(eq(contributions.id, contrib.id));

    await db.insert(ledgerEvents).values({
      groupId: params.groupId,
      actorId: null,
      kind: "reminder_sent",
      detail: {
        memberName: params.memberName,
        cycleNo: params.cycleNo,
        stage: params.stage,
      },
    });
    return;
  }

  const store = readStore();
  const contrib = store.contributions.find(
    (c) => c.id === params.contributionId
  );
  if (!contrib) return;

  contrib.reminderStage = params.stage;
  if (params.stage === 3 && contrib.status === "pending") {
    contrib.status = "late";
  }

  appendLedgerLocal(store, {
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
