create extension if not exists pgcrypto;

create type group_status as enum ('draft','drawn','active','completed');
create type contribution_status as enum ('pending','paid','late');
create type payout_status as enum ('waiting','due','paid');
create type member_role as enum ('admin','member');
create type kyc_status as enum ('unverified','pending','verified','failed');

create table users (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null unique,
  password_hash text,
  date_of_birth date,
  residential_address text,
  state_of_residence text,
  bvn_last4 text,
  bvn_hash text,
  bvn_verified boolean not null default false,
  nin_last4 text,
  nin_hash text,
  nin_verified boolean not null default false,
  kyc_status kyc_status not null default 'unverified',
  kyc_provider text,
  kyc_reference text,
  kyc_verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  amount_kobo bigint not null check (amount_kobo > 0),
  size int not null check (size between 2 and 50),
  start_month date not null,
  status group_status not null default 'draft',
  created_by uuid not null references users(id),
  drawn_at timestamptz,
  created_at timestamptz not null default now()
);

create table members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  user_id uuid references users(id),
  full_name text not null,
  phone text not null,
  role member_role not null default 'member',
  position int,
  created_at timestamptz not null default now(),
  unique (group_id, phone),
  unique (group_id, position)
);

create table cycles (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  cycle_no int not null,
  due_date date not null,
  payout_member_id uuid references members(id),
  payout_status payout_status not null default 'waiting',
  payout_date date,
  unique (group_id, cycle_no)
);

create table contributions (
  id uuid primary key default gen_random_uuid(),
  cycle_id uuid not null references cycles(id) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  amount_kobo bigint not null,
  status contribution_status not null default 'pending',
  paid_at timestamptz,
  confirmed_by uuid references users(id),
  reminder_stage int not null default 0,
  unique (cycle_id, member_id)
);

create table ledger_events (
  id bigserial primary key,
  group_id uuid not null references groups(id) on delete cascade,
  actor_id uuid references users(id),
  kind text not null,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create or replace function block_ledger_changes() returns trigger as $$
begin
  raise exception 'ledger_events is append-only';
end;
$$ language plpgsql;

create trigger ledger_no_update before update or delete on ledger_events
for each row execute function block_ledger_changes();

create index on members (group_id);
create index on cycles (group_id, due_date);
create index on contributions (cycle_id, status);
create index on ledger_events (group_id, created_at desc);
