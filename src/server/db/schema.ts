import {
  bigint,
  bigserial,
  boolean,
  date,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const groupStatusEnum = pgEnum("group_status", [
  "draft",
  "drawn",
  "active",
  "completed",
]);

export const contributionStatusEnum = pgEnum("contribution_status", [
  "pending",
  "paid",
  "late",
]);

export const payoutStatusEnum = pgEnum("payout_status", [
  "waiting",
  "due",
  "paid",
]);

export const memberRoleEnum = pgEnum("member_role", ["admin", "member"]);

export const kycStatusEnum = pgEnum("kyc_status", [
  "unverified",
  "pending",
  "verified",
  "failed",
]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  fullName: text("full_name").notNull(),
  phone: text("phone").notNull().unique(),
  passwordHash: text("password_hash"),
  dateOfBirth: date("date_of_birth"),
  residentialAddress: text("residential_address"),
  stateOfResidence: text("state_of_residence"),
  bvnLast4: text("bvn_last4"),
  bvnHash: text("bvn_hash"),
  bvnVerified: boolean("bvn_verified").default(false).notNull(),
  ninLast4: text("nin_last4"),
  ninHash: text("nin_hash"),
  ninVerified: boolean("nin_verified").default(false).notNull(),
  kycStatus: kycStatusEnum("kyc_status").default("unverified").notNull(),
  kycProvider: text("kyc_provider"),
  kycReference: text("kyc_reference"),
  kycVerifiedAt: timestamp("kyc_verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const groups = pgTable("groups", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  amountKobo: bigint("amount_kobo", { mode: "number" }).notNull(),
  size: integer("size").notNull(),
  startMonth: date("start_month").notNull(),
  status: groupStatusEnum("status").default("draft").notNull(),
  createdBy: uuid("created_by")
    .notNull()
    .references(() => users.id),
  drawnAt: timestamp("drawn_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const members = pgTable(
  "members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    role: memberRoleEnum("role").default("member").notNull(),
    position: integer("position"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("members_group_phone_unique").on(table.groupId, table.phone),
    unique("members_group_position_unique").on(table.groupId, table.position),
  ]
);

export const cycles = pgTable(
  "cycles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    cycleNo: integer("cycle_no").notNull(),
    dueDate: date("due_date").notNull(),
    payoutMemberId: uuid("payout_member_id").references(() => members.id),
    payoutStatus: payoutStatusEnum("payout_status").default("waiting").notNull(),
    payoutDate: date("payout_date"),
  },
  (table) => [unique("cycles_group_cycle_no_unique").on(table.groupId, table.cycleNo)]
);

export const contributions = pgTable(
  "contributions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    cycleId: uuid("cycle_id")
      .notNull()
      .references(() => cycles.id, { onDelete: "cascade" }),
    memberId: uuid("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    amountKobo: bigint("amount_kobo", { mode: "number" }).notNull(),
    status: contributionStatusEnum("status").default("pending").notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    confirmedBy: uuid("confirmed_by").references(() => users.id),
    reminderStage: integer("reminder_stage").default(0).notNull(),
  },
  (table) => [
    unique("contributions_cycle_member_unique").on(table.cycleId, table.memberId),
  ]
);

export const ledgerEvents = pgTable("ledger_events", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  groupId: uuid("group_id")
    .notNull()
    .references(() => groups.id, { onDelete: "cascade" }),
  actorId: uuid("actor_id").references(() => users.id),
  kind: text("kind").notNull(),
  detail: jsonb("detail").$type<Record<string, unknown>>().default({}).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
