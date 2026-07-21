-- ============================================================
--  PropRent — Supabase Database Setup
--  Run this entire script in your Supabase SQL Editor
-- ============================================================

-- 1. TENANTS TABLE
create table if not exists tenants (
  id          uuid primary key default gen_random_uuid(),
  building_id text        not null,
  unit        text        not null,
  name        text        not null,
  phone       text,
  email       text,
  rent        integer     not null,
  lease_start date,
  lease_end   date,
  created_at  timestamptz default now()
);

-- 2. PAYMENTS TABLE
create table if not exists payments (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid        not null references tenants(id) on delete cascade,
  month_key   text        not null,   -- format: "2026-06"
  status      text        not null default 'paid',
  date_paid   date,
  amount      integer     not null,
  created_at  timestamptz default now(),
  unique(tenant_id, month_key)        -- one payment record per tenant per month
);

-- 3. INDEXES for fast lookups
create index if not exists idx_payments_tenant_id on payments(tenant_id);
create index if not exists idx_payments_month_key on payments(month_key);
create index if not exists idx_tenants_building   on tenants(building_id);

-- 4. ROW LEVEL SECURITY (keeps your data private)
alter table tenants  enable row level security;
alter table payments enable row level security;

-- Allow all access for now (you can add auth later)
create policy "Allow all on tenants"  on tenants  for all using (true) with check (true);
create policy "Allow all on payments" on payments for all using (true) with check (true);

-- ============================================================
--  OPTIONAL: Seed sample data to test with
--  Delete this section after you add your real tenants
-- ============================================================
insert into tenants (building_id, unit, name, phone, email, rent, lease_start, lease_end) values
  ('B1', '101', 'Alice Mwangi',   '0712 345678', 'alice@email.com',  12000, '2023-01-01', '2025-12-31'),
  ('B1', '102', 'Brian Ochieng',  '0722 111222', 'brian@email.com',  11500, '2022-06-01', '2024-05-31'),
  ('B1', '201', 'Carol Njeri',    '0733 222333', 'carol@email.com',  13000, '2023-03-01', '2025-02-28'),
  ('B2', 'A1',  'David Kamau',    '0700 444555', 'david@email.com',   9500, '2024-01-01', '2025-12-31'),
  ('B2', 'A2',  'Eva Wanjiku',    '0711 666777', 'eva@email.com',     9500, '2023-07-01', '2025-06-30'),
  ('B3', 'PH1', 'Grace Mutua',    '0755 000111', 'grace@email.com',  15000, '2023-05-01', '2025-04-30'),
  ('B4', 'R01', 'Irene Chebet',   '0777 444555', 'irene@email.com',  14000, '2024-02-01', '2026-01-31'),
  ('B5', 'OW1', 'Karen Achieng',  '0799 888999', 'karen@email.com',  11000, '2022-04-01', '2024-03-31'),
  ('B6', 'MG1', 'Mary Waweru',    '0712 654321', 'mary@email.com',    8500, '2023-02-01', '2025-01-31'),
  ('B6', 'MG2', 'Noah Odhiambo',  '0723 789012', 'noah@email.com',    8500, '2024-04-01', '2026-03-31');
