-- ================= AT_POINT: tables =================
create table public.at_point_settings (
  id integer primary key default 1 check (id = 1),
  is_enabled boolean not null default true,
  name_ar text not null default 'AT_POINT',
  name_en text not null default 'AT_POINT',
  max_balance bigint check (max_balance is null or max_balance > 0),
  new_customer_days integer not null default 30 check (new_customer_days > 0),
  policy_ar text,
  policy_en text,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
insert into public.at_point_settings (id) values (1);

create table public.at_point_earn_rules (
  key text primary key check (key in ('signup','profile_complete','daily_login','referral_inviter','referral_invited','request_created','payment_paid','project_delivered')),
  points integer not null default 0 check (points >= 0),
  is_enabled boolean not null default false
);
insert into public.at_point_earn_rules (key) values
  ('signup'),('profile_complete'),('daily_login'),('referral_inviter'),('referral_invited'),('request_created'),('payment_paid'),('project_delivered');

create table public.at_point_wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0),
  earned_total bigint not null default 0,
  spent_total bigint not null default 0,
  is_frozen boolean not null default false,
  frozen_reason text,
  referred_by uuid,
  updated_at timestamptz not null default now()
);

create table public.at_point_transactions (
  id uuid primary key default gen_random_uuid(),
  tx_number bigint generated always as identity,
  user_id uuid not null references public.profiles(id) on delete cascade,
  points bigint not null check (points <> 0),
  balance_after bigint not null,
  source text not null,
  source_id text,
  reason text,
  admin_id uuid,
  dedupe_key text unique,
  created_at timestamptz not null default now()
);
create index at_point_transactions_user_idx on public.at_point_transactions (user_id, created_at desc);
create index at_point_transactions_created_idx on public.at_point_transactions (created_at desc);

create table public.at_point_tasks (
  id uuid primary key default gen_random_uuid(),
  title_ar text not null,
  title_en text,
  platform text,
  url text,
  instructions_ar text,
  instructions_en text,
  points integer not null check (points > 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.at_point_task_submissions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.at_point_tasks(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  proof text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (task_id, user_id)
);
create index at_point_task_submissions_user_idx on public.at_point_task_submissions (user_id);
create index at_point_task_submissions_status_idx on public.at_point_task_submissions (status);

create table public.at_point_services (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('ready_site','new_site','modification','extra')),
  title_ar text not null,
  title_en text,
  description_ar text,
  description_en text,
  image_url text,
  preview_url text,
  points_price integer not null check (points_price > 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.at_point_packages (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  name_en text,
  color text,
  points integer not null check (points > 0),
  bonus_points integer not null default 0 check (bonus_points >= 0),
  price numeric check (price is null or price >= 0),
  currency text not null default 'EGP',
  features jsonb not null default '[]'::jsonb,
  max_per_user integer check (max_per_user is null or max_per_user > 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.at_point_package_orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity,
  user_id uuid not null references public.profiles(id) on delete cascade,
  package_id uuid references public.at_point_packages(id) on delete set null,
  package_name text not null,
  points bigint not null,
  price numeric,
  currency text,
  payment_note text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  handled_by uuid,
  handled_at timestamptz,
  created_at timestamptz not null default now()
);
create index at_point_package_orders_user_idx on public.at_point_package_orders (user_id);
create index at_point_package_orders_status_idx on public.at_point_package_orders (status);
create index at_point_package_orders_package_idx on public.at_point_package_orders (package_id);

create table public.at_point_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code) and length(code) between 4 and 40),
  kind text not null check (kind in ('topup','discount','bonus','welcome','campaign','package')),
  points integer check (points is null or points > 0),
  discount_type text check (discount_type is null or discount_type in ('percent','fixed')),
  discount_value integer check (discount_value is null or discount_value > 0),
  package_id uuid references public.at_point_packages(id) on delete set null,
  starts_at timestamptz,
  ends_at timestamptz,
  max_uses integer check (max_uses is null or max_uses > 0),
  max_uses_per_user integer not null default 1 check (max_uses_per_user > 0),
  min_order_points integer,
  service_ids uuid[],
  user_id uuid references public.profiles(id) on delete cascade,
  stackable boolean not null default false,
  is_active boolean not null default true,
  uses_count integer not null default 0,
  batch text,
  note text,
  created_at timestamptz not null default now()
);
create index at_point_codes_package_idx on public.at_point_codes (package_id);
create index at_point_codes_user_idx on public.at_point_codes (user_id);

create table public.at_point_offers (
  id uuid primary key default gen_random_uuid(),
  title_ar text not null,
  title_en text,
  description_ar text,
  description_en text,
  image_url text,
  discount_type text not null check (discount_type in ('percent','fixed')),
  discount_value integer not null check (discount_value > 0),
  service_ids uuid[],
  starts_at timestamptz,
  ends_at timestamptz,
  max_uses integer check (max_uses is null or max_uses > 0),
  uses_count integer not null default 0,
  stackable boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.at_point_redemptions (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity,
  user_id uuid not null references public.profiles(id) on delete cascade,
  service_id uuid references public.at_point_services(id) on delete set null,
  service_title text not null,
  base_points bigint not null,
  discount_points bigint not null default 0,
  points bigint not null check (points >= 0),
  code_id uuid references public.at_point_codes(id) on delete set null,
  offer_id uuid references public.at_point_offers(id) on delete set null,
  details text,
  status text not null default 'pending' check (status in ('pending','approved','in_progress','completed','rejected')),
  admin_note text,
  delivery_url text,
  request_key text not null,
  handled_by uuid,
  handled_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, request_key)
);
create index at_point_redemptions_status_idx on public.at_point_redemptions (status);
create index at_point_redemptions_service_idx on public.at_point_redemptions (service_id);
create index at_point_redemptions_code_idx on public.at_point_redemptions (code_id);
create index at_point_redemptions_offer_idx on public.at_point_redemptions (offer_id);

create table public.at_point_code_uses (
  id uuid primary key default gen_random_uuid(),
  code_id uuid references public.at_point_codes(id) on delete set null,
  code text not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  points_granted bigint not null default 0,
  discount_points bigint not null default 0,
  redemption_id uuid references public.at_point_redemptions(id) on delete set null,
  created_at timestamptz not null default now()
);
create index at_point_code_uses_code_idx on public.at_point_code_uses (code_id);
create index at_point_code_uses_user_idx on public.at_point_code_uses (user_id);
create index at_point_code_uses_redemption_idx on public.at_point_code_uses (redemption_id);

-- ================= grants =================
grant select on public.at_point_settings, public.at_point_earn_rules, public.at_point_wallets, public.at_point_transactions,
  public.at_point_tasks, public.at_point_task_submissions, public.at_point_services, public.at_point_packages,
  public.at_point_package_orders, public.at_point_codes, public.at_point_offers, public.at_point_redemptions,
  public.at_point_code_uses to authenticated;
grant update on public.at_point_settings, public.at_point_earn_rules to authenticated;
grant insert, update, delete on public.at_point_tasks, public.at_point_services, public.at_point_packages,
  public.at_point_codes, public.at_point_offers to authenticated;
grant all on public.at_point_settings, public.at_point_earn_rules, public.at_point_wallets, public.at_point_transactions,
  public.at_point_tasks, public.at_point_task_submissions, public.at_point_services, public.at_point_packages,
  public.at_point_package_orders, public.at_point_codes, public.at_point_offers, public.at_point_redemptions,
  public.at_point_code_uses to service_role;

-- ================= row-level security =================
alter table public.at_point_settings enable row level security;
alter table public.at_point_earn_rules enable row level security;
alter table public.at_point_wallets enable row level security;
alter table public.at_point_transactions enable row level security;
alter table public.at_point_tasks enable row level security;
alter table public.at_point_task_submissions enable row level security;
alter table public.at_point_services enable row level security;
alter table public.at_point_packages enable row level security;
alter table public.at_point_package_orders enable row level security;
alter table public.at_point_codes enable row level security;
alter table public.at_point_offers enable row level security;
alter table public.at_point_redemptions enable row level security;
alter table public.at_point_code_uses enable row level security;

create policy at_point_settings_read on public.at_point_settings for select to authenticated using (true);
create policy at_point_settings_admin_update on public.at_point_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy at_point_earn_rules_read on public.at_point_earn_rules for select to authenticated using (true);
create policy at_point_earn_rules_admin_update on public.at_point_earn_rules for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy at_point_wallets_read on public.at_point_wallets for select to authenticated using (auth.uid() = user_id or public.is_admin());
create policy at_point_transactions_read on public.at_point_transactions for select to authenticated using (auth.uid() = user_id or public.is_admin());
create policy at_point_task_submissions_read on public.at_point_task_submissions for select to authenticated using (auth.uid() = user_id or public.is_admin());
create policy at_point_package_orders_read on public.at_point_package_orders for select to authenticated using (auth.uid() = user_id or public.is_admin());
create policy at_point_redemptions_read on public.at_point_redemptions for select to authenticated using (auth.uid() = user_id or public.is_admin());
create policy at_point_code_uses_read on public.at_point_code_uses for select to authenticated using (auth.uid() = user_id or public.is_admin());

create policy at_point_tasks_read on public.at_point_tasks for select to authenticated using (is_active or public.is_admin());
create policy at_point_tasks_admin on public.at_point_tasks for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy at_point_services_read on public.at_point_services for select to authenticated using (is_active or public.is_admin());
create policy at_point_services_admin on public.at_point_services for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy at_point_packages_read on public.at_point_packages for select to authenticated using (is_active or public.is_admin());
create policy at_point_packages_admin on public.at_point_packages for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy at_point_offers_read on public.at_point_offers for select to authenticated using (is_active or public.is_admin());
create policy at_point_offers_admin on public.at_point_offers for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy at_point_codes_admin on public.at_point_codes for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ================= internal helpers (never callable from the app) =================
create function public.at_point_apply(p_user uuid, p_points bigint, p_source text, p_source_id text, p_reason text, p_admin uuid, p_dedupe text)
returns bigint language plpgsql security definer set search_path = public, pg_temp as $$
declare
  w public.at_point_wallets;
  v_new bigint;
  v_max bigint;
begin
  if p_points is null or p_points = 0 then return null; end if;
  insert into public.at_point_wallets (user_id) values (p_user) on conflict (user_id) do nothing;
  select * into w from public.at_point_wallets where user_id = p_user for update;
  if p_dedupe is not null and exists (select 1 from public.at_point_transactions where dedupe_key = p_dedupe) then
    return null;
  end if;
  if w.is_frozen and p_admin is null then raise exception 'AP_FROZEN'; end if;
  v_new := w.balance + p_points;
  if v_new < 0 then raise exception 'AP_INSUFFICIENT'; end if;
  if p_points > 0 and p_source <> 'refund' then
    select max_balance into v_max from public.at_point_settings where id = 1;
    if v_max is not null and v_new > v_max then raise exception 'AP_MAX_BALANCE'; end if;
  end if;
  update public.at_point_wallets set
    balance = v_new,
    earned_total = earned_total + case when p_points > 0 and p_source <> 'refund' then p_points else 0 end,
    spent_total = greatest(spent_total + case when p_source in ('redemption','refund') then -p_points else 0 end, 0),
    updated_at = now()
  where user_id = p_user;
  insert into public.at_point_transactions (user_id, points, balance_after, source, source_id, reason, admin_id, dedupe_key)
  values (p_user, p_points, v_new, p_source, p_source_id, nullif(trim(coalesce(p_reason, '')), ''), p_admin, p_dedupe);
  return v_new;
end $$;

create function public.at_point_reward(p_user uuid, p_rule text, p_source_id text, p_dedupe text)
returns bigint language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.at_point_earn_rules;
begin
  if not coalesce((select is_enabled from public.at_point_settings where id = 1), false) then return 0; end if;
  select * into r from public.at_point_earn_rules where key = p_rule;
  if not found or not r.is_enabled or r.points <= 0 then return 0; end if;
  if public.at_point_apply(p_user, r.points, p_rule, p_source_id, null, null, p_dedupe) is null then return 0; end if;
  return r.points;
end $$;

create function public.at_point_notify(p_user uuid, p_title text, p_body text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.notifications (user_id, title, body, link, category) values (p_user, p_title, p_body, '/account', 'billing');
exception when others then
  raise warning 'at_point notification failed: %', sqlerrm;
end $$;

create function public.at_point_require_user()
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception 'AP_AUTH'; end if;
  if not coalesce((select is_enabled from public.at_point_settings where id = 1), false) then raise exception 'AP_DISABLED'; end if;
  insert into public.at_point_wallets (user_id) values (v) on conflict (user_id) do nothing;
  if (select is_frozen from public.at_point_wallets where user_id = v for update) then raise exception 'AP_FROZEN'; end if;
  return v;
end $$;

create function public.at_point_check_code(c public.at_point_codes, p_user uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if c.id is null or not c.is_active then raise exception 'AP_CODE_INVALID'; end if;
  if c.user_id is not null and c.user_id <> p_user then raise exception 'AP_CODE_INVALID'; end if;
  if c.starts_at is not null and c.starts_at > now() then raise exception 'AP_CODE_INVALID'; end if;
  if c.ends_at is not null and c.ends_at <= now() then raise exception 'AP_CODE_EXPIRED'; end if;
  if c.max_uses is not null and c.uses_count >= c.max_uses then raise exception 'AP_CODE_EXHAUSTED'; end if;
  if (select count(*) from public.at_point_code_uses u where u.code_id = c.id and u.user_id = p_user) >= c.max_uses_per_user then
    raise exception 'AP_CODE_USED';
  end if;
  if c.kind = 'welcome' and (select created_at from public.profiles where id = p_user)
       < now() - make_interval(days => (select new_customer_days from public.at_point_settings where id = 1)) then
    raise exception 'AP_CODE_NEW_ONLY';
  end if;
end $$;

create function public.at_point_price(p_user uuid, p_service uuid, p_code text,
  out base bigint, out discount bigint, out final bigint, out offer_id uuid, out code_id uuid, out code_discount bigint)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  s public.at_point_services;
  c public.at_point_codes;
  v_offer bigint := 0;
  v_offer_stack boolean := false;
  v_code bigint := 0;
begin
  select * into s from public.at_point_services where id = p_service and is_active;
  if not found then raise exception 'AP_SERVICE_UNAVAILABLE'; end if;
  base := s.points_price;

  select x.id, x.stackable, x.amt into offer_id, v_offer_stack, v_offer
  from (
    select f.id, f.stackable,
      case when f.discount_type = 'percent' then floor(s.points_price * least(f.discount_value, 100) / 100.0)::bigint
           else least(f.discount_value, s.points_price)::bigint end as amt
    from public.at_point_offers f
    where f.is_active
      and (f.starts_at is null or f.starts_at <= now())
      and (f.ends_at is null or f.ends_at > now())
      and (f.max_uses is null or f.uses_count < f.max_uses)
      and (f.service_ids is null or cardinality(f.service_ids) = 0 or s.id = any (f.service_ids))
  ) x order by x.amt desc limit 1;
  v_offer := coalesce(v_offer, 0);

  if nullif(trim(coalesce(p_code, '')), '') is not null then
    select * into c from public.at_point_codes where code = upper(trim(p_code));
    perform public.at_point_check_code(c, p_user);
    if c.kind <> 'discount' or c.discount_type is null or c.discount_value is null then raise exception 'AP_CODE_NOT_DISCOUNT'; end if;
    if c.service_ids is not null and cardinality(c.service_ids) > 0 and not (s.id = any (c.service_ids)) then
      raise exception 'AP_CODE_NOT_FOR_SERVICE';
    end if;
    if c.min_order_points is not null and s.points_price < c.min_order_points then raise exception 'AP_CODE_MIN_ORDER'; end if;
    v_code := case when c.discount_type = 'percent' then floor(s.points_price * least(c.discount_value, 100) / 100.0)::bigint
                   else least(c.discount_value, s.points_price)::bigint end;
    code_id := c.id;
  end if;

  -- A code and an offer add up only when both allow it; otherwise the larger one applies alone.
  if v_offer > 0 and v_code > 0 and not (coalesce(v_offer_stack, false) and c.stackable) then
    if v_code >= v_offer then v_offer := 0; offer_id := null;
    else v_code := 0; code_id := null; end if;
  end if;
  if v_offer = 0 then offer_id := null; end if;
  if v_code = 0 then code_id := null; end if;
  discount := least(v_offer + v_code, base);
  code_discount := least(v_code, discount);
  final := base - discount;
end $$;

-- ================= automatic rewards =================
create function public.at_point_on_profile() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  begin
    insert into public.at_point_wallets (user_id) values (new.id) on conflict (user_id) do nothing;
    perform public.at_point_reward(new.id, 'signup', new.id::text, 'signup:' || new.id);
  exception when others then
    raise warning 'at_point signup reward failed: %', sqlerrm;
  end;
  return new;
end $$;
create trigger at_point_profile_created after insert on public.profiles for each row execute function public.at_point_on_profile();

create function public.at_point_on_request() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  begin
    perform public.at_point_reward(new.client_id, 'request_created', new.id::text, 'request_created:' || new.id);
  exception when others then
    raise warning 'at_point request reward failed: %', sqlerrm;
  end;
  return new;
end $$;
create trigger at_point_request_created after insert on public.requests for each row execute function public.at_point_on_request();

create function public.at_point_on_payment() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.status = 'paid' then
    begin
      perform public.at_point_reward(new.client_id, 'payment_paid', new.id::text, 'payment_paid:' || new.id);
    exception when others then
      raise warning 'at_point payment reward failed: %', sqlerrm;
    end;
  end if;
  return new;
end $$;
create trigger at_point_payment_paid after insert or update of status on public.payments for each row execute function public.at_point_on_payment();

create function public.at_point_on_project() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.status in ('delivered', 'completed') then
    begin
      perform public.at_point_reward(new.client_id, 'project_delivered', new.id::text, 'project_delivered:' || new.id);
    exception when others then
      raise warning 'at_point project reward failed: %', sqlerrm;
    end;
  end if;
  return new;
end $$;
create trigger at_point_project_delivered after update of status on public.projects for each row execute function public.at_point_on_project();

-- ================= customer actions =================
create function public.at_point_claim_daily() returns bigint language plpgsql security definer set search_path = public, pg_temp as $$
declare v uuid := public.at_point_require_user();
begin
  return public.at_point_reward(v, 'daily_login', null, 'daily:' || v || ':' || (now() at time zone 'Africa/Cairo')::date);
end $$;

create function public.at_point_claim_profile() returns bigint language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v uuid := public.at_point_require_user();
  p public.profiles;
begin
  select * into p from public.profiles where id = v;
  if coalesce(trim(p.full_name), '') = '' or coalesce(trim(p.phone), '') = ''
     or coalesce(trim(p.country), '') = '' or coalesce(trim(p.city), '') = '' then
    raise exception 'AP_PROFILE_INCOMPLETE';
  end if;
  return public.at_point_reward(v, 'profile_complete', null, 'profile:' || v);
end $$;

create function public.at_point_claim_referral(p_customer_number bigint) returns bigint language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v uuid := public.at_point_require_user();
  v_inviter uuid;
  v_got bigint;
begin
  select id into v_inviter from public.profiles where customer_number = p_customer_number;
  if v_inviter is null or v_inviter = v then raise exception 'AP_REFERRAL_INVALID'; end if;
  if (select created_at from public.profiles where id = v)
       < now() - make_interval(days => (select new_customer_days from public.at_point_settings where id = 1)) then
    raise exception 'AP_REFERRAL_LATE';
  end if;
  if (select referred_by from public.at_point_wallets where user_id = v) is not null then raise exception 'AP_REFERRAL_USED'; end if;
  update public.at_point_wallets set referred_by = v_inviter where user_id = v;
  v_got := public.at_point_reward(v, 'referral_invited', v_inviter::text, 'ref_invited:' || v);
  begin
    perform public.at_point_reward(v_inviter, 'referral_inviter', v::text, 'ref_inviter:' || v);
  exception when others then
    raise warning 'at_point inviter reward failed: %', sqlerrm;
  end;
  return v_got;
end $$;

create function public.at_point_submit_task(p_task uuid, p_proof text) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v uuid := public.at_point_require_user();
  v_proof text := trim(coalesce(p_proof, ''));
  v_id uuid;
begin
  if length(v_proof) < 2 or length(v_proof) > 500 then raise exception 'AP_PROOF_REQUIRED'; end if;
  if not exists (select 1 from public.at_point_tasks where id = p_task and is_active) then raise exception 'AP_TASK_UNAVAILABLE'; end if;
  insert into public.at_point_task_submissions as s (task_id, user_id, proof) values (p_task, v, v_proof)
  on conflict (task_id, user_id) do update
    set proof = excluded.proof, status = 'pending', admin_note = null, reviewed_by = null, reviewed_at = null, created_at = now()
    where s.status = 'rejected'
  returning s.id into v_id;
  if v_id is null then raise exception 'AP_TASK_DONE'; end if;
  return v_id;
end $$;

create function public.at_point_quote(p_service uuid, p_code text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v uuid := auth.uid();
  pr record;
begin
  if v is null then raise exception 'AP_AUTH'; end if;
  select * into pr from public.at_point_price(v, p_service, p_code);
  return jsonb_build_object('base', pr.base, 'discount', pr.discount, 'final', pr.final,
    'code_applied', pr.code_id is not null, 'offer_applied', pr.offer_id is not null,
    'balance', coalesce((select balance from public.at_point_wallets where user_id = v), 0));
end $$;

create function public.at_point_redeem(p_service uuid, p_details text, p_code text, p_request_key text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v uuid := public.at_point_require_user();
  r public.at_point_redemptions;
  pr record;
  v_title text;
  v_code text;
begin
  if p_request_key is null or length(p_request_key) < 8 or length(p_request_key) > 80 then raise exception 'AP_BAD_REQUEST'; end if;
  -- The wallet row is locked by at_point_require_user, so a repeated click waits here and finds the first order.
  select * into r from public.at_point_redemptions where user_id = v and request_key = p_request_key;
  if found then
    return jsonb_build_object('id', r.id, 'order_number', r.order_number, 'points', r.points, 'repeated', true,
      'balance', (select balance from public.at_point_wallets where user_id = v));
  end if;
  if nullif(trim(coalesce(p_code, '')), '') is not null then
    perform 1 from public.at_point_codes where code = upper(trim(p_code)) for update;
  end if;
  select * into pr from public.at_point_price(v, p_service, p_code);
  select title_ar into v_title from public.at_point_services where id = p_service;
  if (select balance from public.at_point_wallets where user_id = v) < pr.final then raise exception 'AP_INSUFFICIENT'; end if;
  insert into public.at_point_redemptions (user_id, service_id, service_title, base_points, discount_points, points, code_id, offer_id, details, request_key)
  values (v, p_service, v_title, pr.base, pr.discount, pr.final, pr.code_id, pr.offer_id, nullif(left(trim(coalesce(p_details, '')), 4000), ''), p_request_key)
  returning * into r;
  perform public.at_point_apply(v, -pr.final, 'redemption', r.id::text, v_title, null, 'redemption:' || r.id);
  if pr.code_id is not null then
    update public.at_point_codes set uses_count = uses_count + 1 where id = pr.code_id returning code into v_code;
    insert into public.at_point_code_uses (code_id, code, user_id, discount_points, redemption_id) values (pr.code_id, v_code, v, pr.code_discount, r.id);
  end if;
  if pr.offer_id is not null then
    update public.at_point_offers set uses_count = uses_count + 1 where id = pr.offer_id;
  end if;
  return jsonb_build_object('id', r.id, 'order_number', r.order_number, 'points', r.points, 'repeated', false,
    'balance', (select balance from public.at_point_wallets where user_id = v));
end $$;

create function public.at_point_redeem_code(p_code text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v uuid := public.at_point_require_user();
  c public.at_point_codes;
  v_points bigint;
  v_use uuid;
  v_balance bigint;
begin
  select * into c from public.at_point_codes where code = upper(trim(coalesce(p_code, ''))) for update;
  perform public.at_point_check_code(c, v);
  if c.kind = 'discount' then raise exception 'AP_CODE_IS_DISCOUNT'; end if;
  if c.kind = 'package' then
    select points + bonus_points into v_points from public.at_point_packages where id = c.package_id;
  else
    v_points := c.points;
  end if;
  if coalesce(v_points, 0) <= 0 then raise exception 'AP_CODE_INVALID'; end if;
  insert into public.at_point_code_uses (code_id, code, user_id, points_granted) values (c.id, c.code, v, v_points) returning id into v_use;
  v_balance := public.at_point_apply(v, v_points, 'code', c.id::text, c.code, null, 'code:' || v_use);
  update public.at_point_codes set uses_count = uses_count + 1 where id = c.id;
  return jsonb_build_object('points', v_points, 'balance', v_balance);
end $$;

create function public.at_point_order_package(p_package uuid, p_note text) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v uuid := public.at_point_require_user();
  k public.at_point_packages;
  v_id uuid;
begin
  select * into k from public.at_point_packages where id = p_package and is_active;
  if not found then raise exception 'AP_PACKAGE_UNAVAILABLE'; end if;
  if exists (select 1 from public.at_point_package_orders where user_id = v and package_id = k.id and status = 'pending') then
    raise exception 'AP_PACKAGE_PENDING';
  end if;
  if k.max_per_user is not null and (select count(*) from public.at_point_package_orders
       where user_id = v and package_id = k.id and status <> 'rejected') >= k.max_per_user then
    raise exception 'AP_PACKAGE_LIMIT';
  end if;
  insert into public.at_point_package_orders (user_id, package_id, package_name, points, price, currency, payment_note)
  values (v, k.id, k.name_ar, k.points + k.bonus_points, k.price, k.currency, nullif(left(trim(coalesce(p_note, '')), 1000), ''))
  returning id into v_id;
  return v_id;
end $$;

-- ================= admin actions =================
create function public.at_point_admin_review_task(p_id uuid, p_approve boolean, p_note text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  s public.at_point_task_submissions;
  t public.at_point_tasks;
begin
  if not public.is_admin() then raise exception 'AP_NOT_ALLOWED' using errcode = '42501'; end if;
  select * into s from public.at_point_task_submissions where id = p_id for update;
  if not found or s.status <> 'pending' then raise exception 'AP_ALREADY_HANDLED'; end if;
  select * into t from public.at_point_tasks where id = s.task_id;
  if p_approve then
    perform public.at_point_apply(s.user_id, t.points, 'task', s.id::text, t.title_ar, auth.uid(), 'task:' || s.id);
  end if;
  update public.at_point_task_submissions set status = case when p_approve then 'approved' else 'rejected' end,
    admin_note = nullif(trim(coalesce(p_note, '')), ''), reviewed_by = auth.uid(), reviewed_at = now() where id = p_id;
  perform public.at_point_notify(s.user_id,
    case when p_approve then 'تم اعتماد مهمتك وإضافة النقاط' else 'لم يتم اعتماد مهمتك' end,
    t.title_ar || coalesce(' — ' || nullif(trim(coalesce(p_note, '')), ''), ''));
end $$;

create function public.at_point_admin_review_package_order(p_id uuid, p_approve boolean, p_note text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare o public.at_point_package_orders;
begin
  if not public.is_admin() then raise exception 'AP_NOT_ALLOWED' using errcode = '42501'; end if;
  select * into o from public.at_point_package_orders where id = p_id for update;
  if not found or o.status <> 'pending' then raise exception 'AP_ALREADY_HANDLED'; end if;
  if p_approve then
    perform public.at_point_apply(o.user_id, o.points, 'package', o.id::text, o.package_name, auth.uid(), 'package:' || o.id);
  end if;
  update public.at_point_package_orders set status = case when p_approve then 'approved' else 'rejected' end,
    admin_note = nullif(trim(coalesce(p_note, '')), ''), handled_by = auth.uid(), handled_at = now() where id = p_id;
  perform public.at_point_notify(o.user_id,
    case when p_approve then 'تم اعتماد طلب الباقة وإضافة النقاط' else 'لم يتم اعتماد طلب الباقة' end,
    o.package_name || coalesce(' — ' || nullif(trim(coalesce(p_note, '')), ''), ''));
end $$;

create function public.at_point_admin_set_redemption(p_id uuid, p_status text, p_note text, p_delivery_url text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.at_point_redemptions;
begin
  if not public.is_admin() then raise exception 'AP_NOT_ALLOWED' using errcode = '42501'; end if;
  if p_status not in ('pending', 'approved', 'in_progress', 'completed', 'rejected') then raise exception 'AP_BAD_REQUEST'; end if;
  select * into r from public.at_point_redemptions where id = p_id for update;
  if not found then raise exception 'AP_BAD_REQUEST'; end if;
  if r.status = 'rejected' or (r.status = 'completed' and p_status = 'rejected') then raise exception 'AP_ALREADY_HANDLED'; end if;
  if p_status = 'rejected' then
    perform public.at_point_apply(r.user_id, r.points, 'refund', r.id::text, r.service_title, auth.uid(), 'refund:' || r.id);
  end if;
  update public.at_point_redemptions set status = p_status, admin_note = nullif(trim(coalesce(p_note, '')), ''),
    delivery_url = nullif(trim(coalesce(p_delivery_url, '')), ''), handled_by = auth.uid(), handled_at = now() where id = p_id;
  if p_status <> r.status then
    perform public.at_point_notify(r.user_id,
      case p_status when 'rejected' then 'تم رفض طلبك بالنقاط وإرجاع نقاطك'
                    when 'completed' then 'اكتمل طلبك بالنقاط'
                    when 'in_progress' then 'بدأ تنفيذ طلبك بالنقاط'
                    when 'approved' then 'تم اعتماد طلبك بالنقاط'
                    else 'تحديث على طلبك بالنقاط' end,
      r.service_title || coalesce(' — ' || nullif(trim(coalesce(p_note, '')), ''), ''));
  end if;
end $$;

create function public.at_point_admin_adjust(p_user uuid, p_points bigint, p_reason text) returns bigint language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then raise exception 'AP_NOT_ALLOWED' using errcode = '42501'; end if;
  if p_points is null or p_points = 0 then raise exception 'AP_BAD_REQUEST'; end if;
  if length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'AP_REASON_REQUIRED'; end if;
  if not exists (select 1 from public.profiles where id = p_user) then raise exception 'AP_BAD_REQUEST'; end if;
  return public.at_point_apply(p_user, p_points, 'manual', null, p_reason, auth.uid(), null);
end $$;

create function public.at_point_admin_freeze(p_user uuid, p_frozen boolean, p_reason text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then raise exception 'AP_NOT_ALLOWED' using errcode = '42501'; end if;
  if p_frozen and length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'AP_REASON_REQUIRED'; end if;
  insert into public.at_point_wallets (user_id) values (p_user) on conflict (user_id) do nothing;
  update public.at_point_wallets set is_frozen = p_frozen, frozen_reason = case when p_frozen then trim(p_reason) else null end, updated_at = now()
  where user_id = p_user;
end $$;

create function public.at_point_admin_overview() returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then raise exception 'AP_NOT_ALLOWED' using errcode = '42501'; end if;
  return jsonb_build_object(
    'granted', (select coalesce(sum(points), 0) from public.at_point_transactions where points > 0 and source <> 'refund'),
    'used', (select coalesce(sum(points), 0) from public.at_point_redemptions where status <> 'rejected'),
    'outstanding', (select coalesce(sum(balance), 0) from public.at_point_wallets),
    'participants', (select count(distinct user_id) from public.at_point_transactions),
    'topups', (select count(*) from public.at_point_code_uses where points_granted > 0)
            + (select count(*) from public.at_point_package_orders where status = 'approved'),
    'redemptions', (select count(*) from public.at_point_redemptions where status <> 'rejected'),
    'discount_given', (select coalesce(sum(discount_points), 0) from public.at_point_redemptions where status <> 'rejected'),
    'code_uses', (select count(*) from public.at_point_code_uses),
    'pending_tasks', (select count(*) from public.at_point_task_submissions where status = 'pending'),
    'pending_orders', (select count(*) from public.at_point_package_orders where status = 'pending'),
    'pending_redemptions', (select count(*) from public.at_point_redemptions where status = 'pending'),
    'active_packages', (select count(*) from public.at_point_packages where is_active),
    'active_codes', (select count(*) from public.at_point_codes where is_active),
    'active_offers', (select count(*) from public.at_point_offers where is_active),
    'top_services', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select service_title as title, count(*) as n, sum(points) as points from public.at_point_redemptions
        where status <> 'rejected' group by 1 order by 2 desc limit 5) x),
    'top_sources', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select source, count(*) as n, sum(points) as points from public.at_point_transactions
        where points > 0 and source <> 'refund' group by 1 order by 3 desc limit 8) x)
  );
end $$;

-- ================= who may call what =================
revoke all on function
  public.at_point_apply(uuid, bigint, text, text, text, uuid, text),
  public.at_point_reward(uuid, text, text, text),
  public.at_point_notify(uuid, text, text),
  public.at_point_require_user(),
  public.at_point_check_code(public.at_point_codes, uuid),
  public.at_point_price(uuid, uuid, text),
  public.at_point_on_profile(), public.at_point_on_request(), public.at_point_on_payment(), public.at_point_on_project(),
  public.at_point_claim_daily(), public.at_point_claim_profile(), public.at_point_claim_referral(bigint),
  public.at_point_submit_task(uuid, text), public.at_point_quote(uuid, text), public.at_point_redeem(uuid, text, text, text),
  public.at_point_redeem_code(text), public.at_point_order_package(uuid, text),
  public.at_point_admin_review_task(uuid, boolean, text), public.at_point_admin_review_package_order(uuid, boolean, text),
  public.at_point_admin_set_redemption(uuid, text, text, text), public.at_point_admin_adjust(uuid, bigint, text),
  public.at_point_admin_freeze(uuid, boolean, text), public.at_point_admin_overview()
from public, anon, authenticated;

grant execute on function
  public.at_point_claim_daily(), public.at_point_claim_profile(), public.at_point_claim_referral(bigint),
  public.at_point_submit_task(uuid, text), public.at_point_quote(uuid, text), public.at_point_redeem(uuid, text, text, text),
  public.at_point_redeem_code(text), public.at_point_order_package(uuid, text),
  public.at_point_admin_review_task(uuid, boolean, text), public.at_point_admin_review_package_order(uuid, boolean, text),
  public.at_point_admin_set_redemption(uuid, text, text, text), public.at_point_admin_adjust(uuid, bigint, text),
  public.at_point_admin_freeze(uuid, boolean, text), public.at_point_admin_overview()
to authenticated;