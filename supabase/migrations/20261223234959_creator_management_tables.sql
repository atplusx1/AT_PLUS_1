-- Creator (affiliate marketer) management: tables. Nobody but an admin can read these tables;
-- a creator only ever gets numbers through creator_my_dashboard().

create table public.creator_settings (
  id int primary key default 1 check (id = 1),
  suspend_disables_link boolean not null default true,
  suspend_disables_code boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
insert into public.creator_settings (id) values (1);

create table public.creator_private (
  id int primary key default 1 check (id = 1),
  ip_salt text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
insert into public.creator_private (id) values (1);

create table public.creators (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 80),
  social_url text check (social_url is null or (length(social_url) <= 300 and social_url ~* '^https?://')),
  platform text not null default 'other' check (platform in ('facebook','instagram','tiktok','youtube','other')),
  contact text check (contact is null or length(contact) <= 160),
  discount_percent numeric(5,2) not null default 0 check (discount_percent >= 0 and discount_percent <= 100),
  commission_percent numeric(5,2) not null default 0 check (commission_percent >= 0 and commission_percent <= 100),
  attribution_days int not null default 30 check (attribution_days between 1 and 365),
  status text not null default 'active' check (status in ('active','suspended')),
  ref_code text not null check (ref_code ~ '^[A-Z][A-Z0-9]{2,19}$'),
  discount_code text not null check (discount_code ~ '^[A-Z][A-Z0-9]{2,23}$'),
  link_revoked boolean not null default false,
  user_id uuid references public.profiles(id) on delete set null,
  claimed_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint creators_ref_code_key unique (ref_code),
  constraint creators_discount_code_key unique (discount_code),
  constraint creators_user_id_key unique (user_id)
);

-- The one-time dashboard key: only its SHA-256 is stored, and no API role can read this table.
create table public.creator_access (
  creator_id uuid primary key references public.creators(id) on delete cascade,
  token_hash text not null,
  issued_at timestamptz not null default now(),
  expires_at timestamptz not null,
  constraint creator_access_token_hash_key unique (token_hash)
);

create table public.creator_visits (
  id bigint generated always as identity primary key,
  creator_id uuid not null references public.creators(id) on delete restrict,
  visitor_key uuid not null,
  client_id uuid references public.profiles(id) on delete set null,
  source text,
  landing_path text,
  ip_hash text,
  created_at timestamptz not null default now()
);
create index creator_visits_creator_created_idx on public.creator_visits (creator_id, created_at);
create index creator_visits_visitor_idx on public.creator_visits (visitor_key);
create index creator_visits_client_idx on public.creator_visits (client_id);
create index creator_visits_created_idx on public.creator_visits (created_at);

-- One row per customer: a customer can never be counted for two creators or twice.
create table public.creator_attributions (
  client_id uuid primary key references public.profiles(id) on delete cascade,
  creator_id uuid not null references public.creators(id) on delete restrict,
  method text not null check (method in ('link','code')),
  new_account boolean not null,
  first_creator_id uuid not null references public.creators(id) on delete restrict,
  first_touch_at timestamptz not null,
  first_source text,
  last_creator_id uuid not null references public.creators(id) on delete restrict,
  last_touch_at timestamptz not null,
  last_source text,
  registered_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index creator_attributions_creator_idx on public.creator_attributions (creator_id, created_at);
create index creator_attributions_first_idx on public.creator_attributions (first_creator_id);
create index creator_attributions_last_idx on public.creator_attributions (last_creator_id);

-- One row per request: a request can never be counted twice.
create table public.creator_requests (
  request_id uuid primary key references public.requests(id) on delete cascade,
  client_id uuid not null,
  creator_id uuid not null references public.creators(id) on delete restrict,
  code_creator_id uuid references public.creators(id) on delete restrict,
  discount_code text,
  discount_percent numeric(5,2),
  created_at timestamptz not null default now(),
  check ((discount_code is null) = (code_creator_id is null))
);
create index creator_requests_creator_idx on public.creator_requests (creator_id, created_at);
create index creator_requests_code_creator_idx on public.creator_requests (code_creator_id);
create index creator_requests_client_idx on public.creator_requests (client_id);

-- The money ledger: one row per confirmed payment, written only by the payment triggers.
create table public.creator_sales (
  payment_id uuid primary key,
  creator_id uuid not null references public.creators(id) on delete restrict,
  client_id uuid not null,
  project_id uuid,
  request_id uuid,
  amount numeric(12,2) not null check (amount > 0),
  currency text,
  commission_percent numeric(5,2) not null,
  commission_amount numeric(12,2) not null,
  cost numeric(12,2) not null default 0 check (cost >= 0),
  status text not null default 'confirmed' check (status in ('confirmed','refunded','void')),
  confirmed_at timestamptz not null,
  confirmed_by uuid,
  reversed_at timestamptz,
  reversed_by uuid,
  created_at timestamptz not null default now()
);
create index creator_sales_creator_idx on public.creator_sales (creator_id, confirmed_at);
create index creator_sales_client_idx on public.creator_sales (client_id);

create table public.creator_audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  creator_id uuid,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index creator_audit_logs_creator_idx on public.creator_audit_logs (creator_id, created_at);
create index creator_audit_logs_created_idx on public.creator_audit_logs (created_at);

-- Read-only for admins; every write goes through a checked function. No grant at all on the two private tables.
grant select on public.creator_settings, public.creators, public.creator_visits, public.creator_attributions,
  public.creator_requests, public.creator_sales, public.creator_audit_logs to authenticated;
grant all on public.creator_settings, public.creator_private, public.creators, public.creator_access, public.creator_visits,
  public.creator_attributions, public.creator_requests, public.creator_sales, public.creator_audit_logs to service_role;
revoke all on public.creator_private, public.creator_access from anon, authenticated;
revoke all on public.creator_settings, public.creators, public.creator_visits, public.creator_attributions,
  public.creator_requests, public.creator_sales, public.creator_audit_logs from anon;

alter table public.creator_settings enable row level security;
alter table public.creator_private enable row level security;
alter table public.creators enable row level security;
alter table public.creator_access enable row level security;
alter table public.creator_visits enable row level security;
alter table public.creator_attributions enable row level security;
alter table public.creator_requests enable row level security;
alter table public.creator_sales enable row level security;
alter table public.creator_audit_logs enable row level security;

create policy creator_settings_admin_read on public.creator_settings for select to authenticated using (public.is_admin());
create policy creators_admin_read on public.creators for select to authenticated using (public.is_admin());
create policy creator_visits_admin_read on public.creator_visits for select to authenticated using (public.is_admin());
create policy creator_attributions_admin_read on public.creator_attributions for select to authenticated using (public.is_admin());
create policy creator_requests_admin_read on public.creator_requests for select to authenticated using (public.is_admin());
create policy creator_sales_admin_read on public.creator_sales for select to authenticated using (public.is_admin());
create policy creator_audit_logs_admin_read on public.creator_audit_logs for select to authenticated using (public.is_admin());

-- Who confirmed a payment, and when: set only by the payment trigger.
alter table public.payments add column if not exists confirmed_at timestamptz;
alter table public.payments add column if not exists confirmed_by uuid;

-- The customer request form writes these two columns; the insert was refused without this.
grant insert (specs, design_prefs) on public.requests to authenticated;

alter publication supabase_realtime add table public.creators, public.creator_visits, public.creator_attributions,
  public.creator_requests, public.creator_sales;
