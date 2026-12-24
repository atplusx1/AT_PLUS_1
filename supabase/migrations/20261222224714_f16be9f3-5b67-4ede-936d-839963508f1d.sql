-- ================= WEBSITE PACKAGES =================
alter table public.packages
  add column if not exists name_en text,
  add column if not exists tagline_ar text,
  add column if not exists tagline_en text,
  add column if not exists description_ar text,
  add column if not exists description_en text,
  add column if not exists image_url text,
  add column if not exists currency text not null default 'EGP',
  add column if not exists points_price integer,
  add column if not exists pages_count integer,
  add column if not exists includes_hosting boolean not null default false,
  add column if not exists includes_domain boolean not null default false,
  add column if not exists discount_percent integer not null default 0,
  add column if not exists payment_mode text not null default 'cash',
  add column if not exists is_featured boolean not null default false,
  add column if not exists sort_order integer not null default 0,
  add column if not exists features_en jsonb not null default '[]'::jsonb,
  add column if not exists referral_bonus_points integer,
  add column if not exists created_at timestamptz not null default now();

alter table public.packages
  add constraint packages_payment_mode_check check (payment_mode in ('cash','points','both')),
  add constraint packages_discount_check check (discount_percent between 0 and 100),
  add constraint packages_points_price_check check (points_price is null or points_price > 0),
  add constraint packages_referral_bonus_check check (referral_bonus_points is null or referral_bonus_points >= 0);

alter table public.requests add column if not exists package_id uuid references public.packages(id) on delete set null;
create index if not exists requests_package_id_idx on public.requests (package_id);

create table public.package_orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity,
  user_id uuid not null references public.profiles(id) on delete cascade,
  package_id uuid references public.packages(id) on delete set null,
  package_name text not null,
  request_id uuid references public.requests(id) on delete set null,
  pay_method text not null check (pay_method in ('cash','points')),
  price numeric,
  currency text,
  points_paid bigint not null default 0 check (points_paid >= 0),
  discount_percent integer not null default 0,
  refunded boolean not null default false,
  request_key text not null unique,
  created_at timestamptz not null default now()
);
create index package_orders_user_idx on public.package_orders (user_id);
create index package_orders_package_idx on public.package_orders (package_id);
create index package_orders_request_idx on public.package_orders (request_id);
grant select on public.package_orders to authenticated;
grant all on public.package_orders to service_role;
alter table public.package_orders enable row level security;
create policy package_orders_read on public.package_orders for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

-- ================= REFERRALS: TABLES =================
create table public.referral_settings (
  id integer primary key default 1 check (id = 1),
  is_enabled boolean not null default true,
  inviter_points integer not null default 250 check (inviter_points >= 0),
  welcome_enabled boolean not null default false,
  welcome_points integer not null default 0 check (welcome_points >= 0),
  first_purchase_points integer not null default 0 check (first_purchase_points >= 0),
  max_per_user integer check (max_per_user is null or max_per_user > 0),
  link_valid_days integer check (link_valid_days is null or link_valid_days > 0),
  require_confirmed boolean not null default true,
  manual_review boolean not null default false,
  terms_ar text,
  terms_en text,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
grant select, update on public.referral_settings to authenticated;
grant all on public.referral_settings to service_role;
alter table public.referral_settings enable row level security;
create policy referral_settings_admin_read on public.referral_settings for select to authenticated using (public.is_admin());
create policy referral_settings_admin_update on public.referral_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
insert into public.referral_settings (id) values (1);

create table public.referral_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  inviter_points integer not null check (inviter_points >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.referral_campaigns to authenticated;
grant all on public.referral_campaigns to service_role;
alter table public.referral_campaigns enable row level security;
create policy referral_campaigns_admin on public.referral_campaigns for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.referral_codes (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  code text not null unique,
  is_active boolean not null default true,
  issued_at timestamptz not null default now()
);
grant select, update on public.referral_codes to authenticated;
grant all on public.referral_codes to service_role;
alter table public.referral_codes enable row level security;
create policy referral_codes_read on public.referral_codes for select to authenticated using (auth.uid() = user_id or public.is_admin());
create policy referral_codes_admin_update on public.referral_codes for update to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.referral_visits (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  code text not null,
  source text,
  visitor_key text not null,
  created_at timestamptz not null default now(),
  unique (owner_id, visitor_key)
);
grant select on public.referral_visits to authenticated;
grant all on public.referral_visits to service_role;
alter table public.referral_visits enable row level security;
create policy referral_visits_read on public.referral_visits for select to authenticated using (auth.uid() = owner_id or public.is_admin());

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referral_number bigint generated always as identity,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  invited_id uuid not null unique references public.profiles(id) on delete cascade,
  code text not null,
  source text,
  status text not null default 'awaiting' check (status in ('awaiting','pending','approved','rejected')),
  points bigint not null default 0,
  welcome_points bigint not null default 0,
  purchase_points bigint not null default 0,
  purchase_at timestamptz,
  campaign_id uuid references public.referral_campaigns(id) on delete set null,
  reason text,
  visited_at timestamptz,
  registered_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid,
  check (owner_id <> invited_id)
);
create index referrals_owner_idx on public.referrals (owner_id);
create index referrals_status_idx on public.referrals (status);
create index referrals_campaign_idx on public.referrals (campaign_id);
grant select on public.referrals to authenticated;
grant all on public.referrals to service_role;
alter table public.referrals enable row level security;
create policy referrals_read on public.referrals for select to authenticated
  using (auth.uid() = owner_id or auth.uid() = invited_id or public.is_admin());

-- ================= REFERRALS: CODES =================
create or replace function public.referral_new_code() returns text
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  a constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  b bytea;
  c text;
begin
  loop
    b := uuid_send(gen_random_uuid());
    c := 'AT';
    for i in 0..4 loop
      c := c || substr(a, 1 + (get_byte(b, i) % 32), 1);
    end loop;
    exit when not exists (select 1 from public.referral_codes where code = c);
  end loop;
  return c;
end $$;

create or replace function public.referral_on_profile() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  begin
    insert into public.referral_codes (user_id, code) values (new.id, public.referral_new_code())
    on conflict (user_id) do nothing;
  exception when others then
    raise warning 'referral code creation failed: %', sqlerrm;
  end;
  return new;
end $$;
create trigger referral_profile_created after insert on public.profiles
  for each row execute function public.referral_on_profile();

do $$
declare p record;
begin
  for p in select id from public.profiles loop
    insert into public.referral_codes (user_id, code) values (p.id, public.referral_new_code()) on conflict (user_id) do nothing;
  end loop;
end $$;

-- ================= REFERRALS: GRANTING (server only) =================
create or replace function public.referral_grant(p_id uuid, p_admin uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r public.referrals;
  s public.referral_settings;
  v_camp uuid;
  v_pts bigint;
  v_wel bigint;
begin
  select * into r from public.referrals where id = p_id for update;
  if not found or r.status = 'approved' then return; end if;
  select * into s from public.referral_settings where id = 1;
  if not coalesce((select is_enabled from public.at_point_settings where id = 1), false) then
    raise exception 'AP_DISABLED';
  end if;
  select id, inviter_points into v_camp, v_pts from public.referral_campaigns
    where is_active and (starts_at is null or starts_at <= r.registered_at) and (ends_at is null or ends_at > r.registered_at)
    order by inviter_points desc limit 1;
  if v_camp is null then v_pts := s.inviter_points; end if;
  if v_pts > 0 then
    perform public.at_point_apply(r.owner_id, v_pts, 'referral_inviter', r.invited_id::text, null, p_admin, 'ref_inviter:' || r.invited_id);
  end if;
  v_wel := case when s.welcome_enabled then s.welcome_points else 0 end;
  if v_wel > 0 then
    perform public.at_point_apply(r.invited_id, v_wel, 'referral_invited', r.owner_id::text, null, p_admin, 'ref_invited:' || r.invited_id);
  end if;
  update public.at_point_wallets set referred_by = r.owner_id where user_id = r.invited_id and referred_by is null;
  update public.referrals set status = 'approved', points = v_pts, welcome_points = v_wel, campaign_id = v_camp,
    reason = null, decided_at = now(), decided_by = p_admin where id = p_id;
  perform public.at_point_notify(r.owner_id, 'تم اعتماد إحالة جديدة', '+' || v_pts || ' نقطة من دعوتك لعميل جديد');
end $$;

create or replace function public.referral_finalize(p_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r public.referrals;
begin
  select * into r from public.referrals where id = p_id for update;
  if not found or r.status <> 'awaiting' then return; end if;
  if (select manual_review from public.referral_settings where id = 1) then
    update public.referrals set status = 'pending' where id = p_id;
    return;
  end if;
  begin
    perform public.referral_grant(p_id, null);
  exception when others then
    update public.referrals set status = 'pending', reason = left(sqlerrm, 200) where id = p_id;
  end;
end $$;

create or replace function public.referral_register(p_user uuid, p_code text, p_visitor text, p_confirmed boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  s public.referral_settings;
  c public.referral_codes;
  v_id uuid;
  v_count integer;
  v_visit timestamptz;
  v_source text;
begin
  if p_code is null or trim(p_code) = '' then return; end if;
  select * into s from public.referral_settings where id = 1;
  if not found or not s.is_enabled then return; end if;
  select * into c from public.referral_codes where code = upper(trim(p_code));
  if not found or not c.is_active then return; end if;
  if c.user_id = p_user then return; end if;
  if s.link_valid_days is not null and c.issued_at < now() - make_interval(days => s.link_valid_days) then return; end if;
  if not exists (select 1 from public.profiles where id = p_user) then return; end if;
  if exists (select 1 from public.referrals where invited_id = p_user) then return; end if;
  -- one registration at a time per inviter, so the cap cannot be passed by parallel sign-ups
  perform 1 from public.referral_codes where user_id = c.user_id for update;
  select count(*) into v_count from public.referrals where owner_id = c.user_id and status <> 'rejected';
  select created_at, source into v_visit, v_source from public.referral_visits
    where owner_id = c.user_id and visitor_key = p_visitor;
  if s.max_per_user is not null and v_count >= s.max_per_user then
    insert into public.referrals (owner_id, invited_id, code, source, status, reason, visited_at, decided_at)
    values (c.user_id, p_user, c.code, v_source, 'rejected', 'LIMIT', v_visit, now())
    on conflict (invited_id) do nothing;
    return;
  end if;
  insert into public.referrals (owner_id, invited_id, code, source, status, visited_at)
  values (c.user_id, p_user, c.code, v_source, 'awaiting', v_visit)
  on conflict (invited_id) do nothing
  returning id into v_id;
  if v_id is null then return; end if;
  if p_confirmed or not s.require_confirmed then
    perform public.referral_finalize(v_id);
  end if;
end $$;

create or replace function public.referral_first_purchase(p_user uuid, p_package uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r public.referrals;
  s public.referral_settings;
  v bigint;
begin
  select * into r from public.referrals where invited_id = p_user and status = 'approved' and purchase_at is null for update;
  if not found then return; end if;
  select * into s from public.referral_settings where id = 1;
  if not found or not s.is_enabled then return; end if;
  v := coalesce((select referral_bonus_points from public.packages where id = p_package), s.first_purchase_points, 0);
  if v > 0 then
    perform public.at_point_apply(r.owner_id, v, 'referral_purchase', p_user::text, null, null, 'ref_purchase:' || p_user);
    perform public.at_point_notify(r.owner_id, 'مكافأة أول عملية شراء لعميل دعوته', '+' || v || ' نقطة');
  end if;
  update public.referrals set purchase_points = v, purchase_at = now() where id = r.id;
end $$;

-- a brand-new account created through an invite link
create or replace function public.referral_on_signup() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  begin
    perform public.referral_register(
      new.id,
      new.raw_user_meta_data->>'referral_code',
      left(coalesce(new.raw_user_meta_data->>'referral_visitor', ''), 64),
      new.email_confirmed_at is not null or new.phone_confirmed_at is not null);
  exception when others then
    raise warning 'referral registration failed: %', sqlerrm;
  end;
  return new;
end $$;
create trigger on_auth_user_referral after insert on auth.users
  for each row execute function public.referral_on_signup();

create or replace function public.referral_on_confirm() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid;
begin
  if (new.email_confirmed_at is not null and old.email_confirmed_at is null)
     or (new.phone_confirmed_at is not null and old.phone_confirmed_at is null) then
    begin
      select id into v_id from public.referrals where invited_id = new.id and status = 'awaiting';
      if v_id is not null then perform public.referral_finalize(v_id); end if;
    exception when others then
      raise warning 'referral confirmation failed: %', sqlerrm;
    end;
  end if;
  return new;
end $$;
create trigger on_auth_user_referral_confirmed after update of email_confirmed_at, phone_confirmed_at on auth.users
  for each row execute function public.referral_on_confirm();

revoke all on function public.referral_new_code() from public, anon, authenticated;
revoke all on function public.referral_grant(uuid, uuid) from public, anon, authenticated;
revoke all on function public.referral_finalize(uuid) from public, anon, authenticated;
revoke all on function public.referral_register(uuid, text, text, boolean) from public, anon, authenticated;
revoke all on function public.referral_first_purchase(uuid, uuid) from public, anon, authenticated;
revoke all on function public.referral_on_signup() from public, anon, authenticated;
revoke all on function public.referral_on_confirm() from public, anon, authenticated;
revoke all on function public.referral_on_profile() from public, anon, authenticated;

-- ================= REFERRALS: CALLED BY THE SITE =================
create or replace function public.referral_track_visit(p_code text, p_source text, p_visitor text) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  s public.referral_settings;
  c public.referral_codes;
begin
  select * into s from public.referral_settings where id = 1;
  if not found or not s.is_enabled then return false; end if;
  if p_code is null or p_visitor is null or length(p_visitor) not between 8 and 64 then return false; end if;
  select * into c from public.referral_codes where code = upper(trim(p_code)) and is_active;
  if not found then return false; end if;
  if s.link_valid_days is not null and c.issued_at < now() - make_interval(days => s.link_valid_days) then return false; end if;
  if auth.uid() is not null then return true; end if;
  insert into public.referral_visits (owner_id, code, source, visitor_key)
  values (c.user_id, c.code, nullif(left(trim(coalesce(p_source, '')), 40), ''), p_visitor)
  on conflict (owner_id, visitor_key) do nothing;
  return true;
end $$;
revoke all on function public.referral_track_visit(text, text, text) from public;
grant execute on function public.referral_track_visit(text, text, text) to anon, authenticated;

create or replace function public.referral_overview() returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v uuid := auth.uid();
  s public.referral_settings;
  c public.referral_codes;
begin
  if v is null then raise exception 'AP_AUTH'; end if;
  select * into s from public.referral_settings where id = 1;
  insert into public.referral_codes (user_id, code) values (v, public.referral_new_code()) on conflict (user_id) do nothing;
  select * into c from public.referral_codes where user_id = v;
  return jsonb_build_object(
    'enabled', s.is_enabled,
    'code', c.code,
    'code_active', c.is_active,
    'expires_at', case when s.link_valid_days is null then null else c.issued_at + make_interval(days => s.link_valid_days) end,
    'inviter_points', coalesce((select max(inviter_points) from public.referral_campaigns
        where is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())), s.inviter_points),
    'welcome_points', case when s.welcome_enabled then s.welcome_points else 0 end,
    'first_purchase_points', s.first_purchase_points,
    'require_confirmed', s.require_confirmed,
    'manual_review', s.manual_review,
    'max_per_user', s.max_per_user,
    'terms_ar', s.terms_ar,
    'terms_en', s.terms_en,
    'visits', (select count(*) from public.referral_visits where owner_id = v),
    'approved', (select count(*) from public.referrals where owner_id = v and status = 'approved'),
    'pending', (select count(*) from public.referrals where owner_id = v and status in ('pending','awaiting')),
    'points_total', (select coalesce(sum(points + purchase_points), 0) from public.referrals where owner_id = v and status = 'approved'),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'id', r.id,
        'name', coalesce(nullif(trim(p.display_name), ''), nullif(trim(p.first_name), ''), split_part(trim(p.full_name), ' ', 1)),
        'status', r.status,
        'points', r.points + r.purchase_points,
        'reason', r.reason,
        'registered_at', r.registered_at) order by r.registered_at desc)
      from public.referrals r join public.profiles p on p.id = r.invited_id where r.owner_id = v), '[]'::jsonb)
  );
end $$;
revoke all on function public.referral_overview() from public, anon;
grant execute on function public.referral_overview() to authenticated;

create or replace function public.referral_renew_code() returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v uuid := auth.uid();
  s public.referral_settings;
  c public.referral_codes;
  v_code text;
begin
  if v is null then raise exception 'AP_AUTH'; end if;
  select * into s from public.referral_settings where id = 1;
  select * into c from public.referral_codes where user_id = v for update;
  if not found or not c.is_active then raise exception 'REF_CODE_OFF'; end if;
  if s.link_valid_days is null or c.issued_at >= now() - make_interval(days => s.link_valid_days) then
    raise exception 'REF_NOT_EXPIRED';
  end if;
  v_code := public.referral_new_code();
  update public.referral_codes set code = v_code, issued_at = now() where user_id = v;
  return v_code;
end $$;
revoke all on function public.referral_renew_code() from public, anon;
grant execute on function public.referral_renew_code() to authenticated;

create or replace function public.referral_admin_decide(p_id uuid, p_approve boolean, p_reason text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r public.referrals;
  v_reason text := nullif(left(trim(coalesce(p_reason, '')), 500), '');
begin
  if not public.is_admin() then raise exception 'AP_NOT_ALLOWED' using errcode = '42501'; end if;
  select * into r from public.referrals where id = p_id for update;
  if not found or r.status not in ('awaiting','pending') then raise exception 'REF_ALREADY_HANDLED'; end if;
  if p_approve then
    perform public.referral_grant(p_id, auth.uid());
  else
    if v_reason is null then raise exception 'REF_REASON_REQUIRED'; end if;
    update public.referrals set status = 'rejected', reason = v_reason, decided_at = now(), decided_by = auth.uid() where id = p_id;
    perform public.at_point_notify(r.owner_id, 'لم يتم اعتماد إحالة', v_reason);
  end if;
end $$;
revoke all on function public.referral_admin_decide(uuid, boolean, text) from public, anon;
grant execute on function public.referral_admin_decide(uuid, boolean, text) to authenticated;

-- the older "enter the inviter's customer number" action is replaced by the system above
drop function if exists public.at_point_claim_referral(bigint);

-- ================= ORDERING A WEBSITE PACKAGE =================
create or replace function public.website_package_order(p_package uuid, p_pay text, p_details text, p_request_key text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v uuid := auth.uid();
  k public.packages;
  o public.package_orders;
  v_points bigint := 0;
  v_price numeric;
  v_req uuid;
  v_num text;
  v_details text := nullif(left(trim(coalesce(p_details, '')), 3000), '');
begin
  if v is null then raise exception 'AP_AUTH'; end if;
  if p_request_key is null or length(p_request_key) not between 8 and 80 then raise exception 'PKG_BAD_KEY'; end if;
  select * into o from public.package_orders where request_key = p_request_key;
  if found then
    if o.user_id <> v then raise exception 'PKG_BAD_KEY'; end if;
    return jsonb_build_object('order_number', o.order_number, 'points', o.points_paid,
      'request_number', (select request_number from public.requests where id = o.request_id));
  end if;
  select * into k from public.packages where id = p_package and coalesce(is_published, true);
  if not found then raise exception 'PKG_UNAVAILABLE'; end if;
  if p_pay is null or p_pay not in ('cash','points')
     or (p_pay = 'cash' and k.payment_mode = 'points')
     or (p_pay = 'points' and (k.payment_mode = 'cash' or k.points_price is null)) then
    raise exception 'PKG_PAY_MODE';
  end if;
  if p_pay = 'points' then
    perform public.at_point_require_user();
    v_points := ceil(k.points_price::numeric * (100 - k.discount_percent) / 100);
  end if;
  v_price := case when k.price is null then null else round(k.price * (100 - k.discount_percent) / 100, 2) end;
  v_num := 'REQ-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  insert into public.requests (client_id, request_number, title, site_type, description, currency, package_id, status, specs)
  values (v, v_num, 'باقة ' || k.name, 'website',
    concat_ws(E'\n', 'طلب باقة: ' || k.name, case when p_pay = 'points' then 'الدفع: بالنقاط (' || v_points || ')' else 'الدفع: نقدًا' end, v_details),
    k.currency, k.id, 'new',
    jsonb_build_object('package', jsonb_build_object('id', k.id, 'name', k.name, 'pay_method', p_pay, 'price', v_price, 'points', v_points)))
  returning id into v_req;
  insert into public.package_orders (user_id, package_id, package_name, request_id, pay_method, price, currency, points_paid, discount_percent, request_key)
  values (v, k.id, k.name, v_req, p_pay, v_price, k.currency, v_points, k.discount_percent, p_request_key)
  returning * into o;
  if v_points > 0 then
    perform public.at_point_apply(v, -v_points, 'redemption', o.id::text, 'باقة موقع: ' || k.name, null, 'pkg:' || o.id);
    begin
      perform public.referral_first_purchase(v, k.id);
    exception when others then
      raise warning 'referral purchase bonus failed: %', sqlerrm;
    end;
  end if;
  return jsonb_build_object('order_number', o.order_number, 'points', v_points, 'request_number', v_num);
end $$;
revoke all on function public.website_package_order(uuid, text, text, text) from public, anon;
grant execute on function public.website_package_order(uuid, text, text, text) to authenticated;

-- points paid for a package go back when the request is rejected
create or replace function public.package_order_on_request() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare o public.package_orders;
begin
  if new.status = 'rejected' and old.status is distinct from new.status then
    for o in select * from public.package_orders where request_id = new.id and points_paid > 0 and not refunded for update loop
      perform public.at_point_apply(o.user_id, o.points_paid, 'refund', o.id::text, 'استرجاع نقاط باقة: ' || o.package_name,
        coalesce(auth.uid(), o.user_id), 'pkg_refund:' || o.id);
      update public.package_orders set refunded = true where id = o.id;
      perform public.at_point_notify(o.user_id, 'تم استرجاع نقاط الباقة', o.package_name || ' — ' || o.points_paid || ' نقطة');
    end loop;
  end if;
  return new;
end $$;
revoke all on function public.package_order_on_request() from public, anon, authenticated;
create trigger package_order_request_rejected after update of status on public.requests
  for each row execute function public.package_order_on_request();

-- a paid payment is also the invited customer's first purchase
create or replace function public.at_point_on_payment() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.status = 'paid' then
    begin
      perform public.at_point_reward(new.client_id, 'payment_paid', new.id::text, 'payment_paid:' || new.id);
    exception when others then
      raise warning 'at_point payment reward failed: %', sqlerrm;
    end;
    begin
      perform public.referral_first_purchase(new.client_id,
        (select rq.package_id from public.projects p join public.requests rq on rq.id = p.request_id where p.id = new.project_id));
    exception when others then
      raise warning 'referral purchase bonus failed: %', sqlerrm;
    end;
  end if;
  return new;
end $$;