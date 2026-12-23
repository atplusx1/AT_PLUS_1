-- ===================== internal helpers (never callable through the API) =====================
create or replace function public.creator_require_admin() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'CR_FORBIDDEN'; end if;
end $$;

create or replace function public.creator_log(p_action text, p_creator uuid, p_entity text, p_details jsonb) returns void
language sql security definer set search_path = public, pg_temp as $$
  insert into public.creator_audit_logs (actor_id, action, creator_id, entity_id, details)
  values (auth.uid(), p_action, p_creator, p_entity, coalesce(p_details, '{}'::jsonb));
$$;

create or replace function public.creator_rand(p_len int) returns text
language sql volatile set search_path = public, pg_temp as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + (get_byte(uuid_send(gen_random_uuid()), 0) % 32), 1), '')
  from generate_series(1, greatest(p_len, 1));
$$;

create or replace function public.creator_slug(p_name text) returns text
language plpgsql volatile set search_path = public, pg_temp as $$
declare s text;
begin
  s := split_part(btrim(coalesce(p_name, '')), ' ', 1);
  s := replace(replace(replace(s, 'ش', 'SH'), 'خ', 'KH'), 'ث', 'TH');
  s := translate(s, 'اأإآبتجحدذرزسصضطظعغفقكلمنهةويىئؤ', 'AAEABTGHDZRZSSDTZAGFKKLMNHAOYAEO');
  s := upper(regexp_replace(s, '[^A-Za-z0-9]', '', 'g'));
  s := left(regexp_replace(s, '^[0-9]+', ''), 10);
  if length(s) < 3 then s := left('CR' || s || public.creator_rand(3), 10); end if;
  return s;
end $$;

create or replace function public.creator_gen(p_name text, p_discount numeric, out o_ref text, out o_code text)
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare
  v_base text := public.creator_slug(p_name);
  v_sfx text := case when round(coalesce(p_discount, 0)) > 0 then round(p_discount)::int::text else '' end;
  i int := 0;
begin
  o_ref := v_base;
  while exists (select 1 from public.creators where ref_code = o_ref) loop
    i := i + 1;
    o_ref := v_base || public.creator_rand(2 + i / 6);
    exit when i > 40;
  end loop;
  i := 0;
  o_code := v_base || v_sfx;
  while exists (select 1 from public.creators where discount_code = o_code) loop
    i := i + 1;
    o_code := v_base || public.creator_rand(2 + i / 6) || v_sfx;
    exit when i > 40;
  end loop;
end $$;

create or replace function public.creator_validate(p_name text, p_social_url text, p_platform text, p_contact text, p_discount numeric, p_commission numeric, p_days int)
returns void language plpgsql immutable set search_path = public, pg_temp as $$
begin
  if p_name is null or length(btrim(p_name)) not between 2 and 80 then raise exception 'CR_NAME'; end if;
  if p_social_url is not null and btrim(p_social_url) <> '' and (length(p_social_url) > 300 or p_social_url !~* '^https?://[^\s]+$') then raise exception 'CR_URL'; end if;
  if p_platform is null or p_platform not in ('facebook','instagram','tiktok','youtube','other') then raise exception 'CR_PLATFORM'; end if;
  if p_contact is not null and length(p_contact) > 160 then raise exception 'CR_CONTACT'; end if;
  if p_discount is null or p_discount < 0 or p_discount > 100 then raise exception 'CR_PERCENT'; end if;
  if p_commission is null or p_commission < 0 or p_commission > 100 then raise exception 'CR_PERCENT'; end if;
  if p_days is null or p_days < 1 or p_days > 365 then raise exception 'CR_DAYS'; end if;
end $$;

create or replace function public.creator_issue_access(p_creator uuid) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  insert into public.creator_access (creator_id, token_hash, issued_at, expires_at)
  values (p_creator, encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), now(), now() + interval '14 days')
  on conflict (creator_id) do update set token_hash = excluded.token_hash, issued_at = excluded.issued_at, expires_at = excluded.expires_at;
  return v_token;
end $$;

create or replace function public.creator_link_active(p_creator public.creators) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select not p_creator.link_revoked
     and (p_creator.status = 'active' or not (select suspend_disables_link from public.creator_settings where id = 1));
$$;

create or replace function public.creator_code_active(p_creator public.creators) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select p_creator.status = 'active' or not (select suspend_disables_code from public.creator_settings where id = 1);
$$;

-- Decides which creator a customer belongs to. Policy: the FIRST creator whose link the person opened
-- before creating the account (inside that creator's validity window) keeps the customer for good;
-- every later source is only recorded (last touch + the visit log).
create or replace function public.creator_resolve(p_user uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_reg timestamptz; f record; l record;
begin
  select created_at into v_reg from public.profiles where id = p_user;
  if v_reg is null then return; end if;
  if exists (select 1 from public.user_roles where user_id = p_user and role = 'admin') then return; end if;
  if not exists (select 1 from public.creator_attributions where client_id = p_user) then
    select v.creator_id, v.created_at, v.source into f
      from public.creator_visits v join public.creators c on c.id = v.creator_id
     where v.client_id = p_user and c.user_id is distinct from p_user
       and v.created_at <= v_reg and v.created_at >= v_reg - make_interval(days => c.attribution_days)
     order by v.created_at asc, v.id asc limit 1;
    if not found then return; end if;
    select v.creator_id, v.created_at, v.source into l
      from public.creator_visits v join public.creators c on c.id = v.creator_id
     where v.client_id = p_user and c.user_id is distinct from p_user
       and v.created_at <= v_reg and v.created_at >= v_reg - make_interval(days => c.attribution_days)
     order by v.created_at desc, v.id desc limit 1;
    insert into public.creator_attributions (client_id, creator_id, method, new_account, first_creator_id, first_touch_at, first_source,
                                             last_creator_id, last_touch_at, last_source, registered_at)
    values (p_user, f.creator_id, 'link', true, f.creator_id, f.created_at, f.source, l.creator_id, l.created_at, l.source, v_reg)
    on conflict (client_id) do nothing;
  else
    select v.creator_id, v.created_at, v.source into l
      from public.creator_visits v join public.creators c on c.id = v.creator_id
     where v.client_id = p_user and c.user_id is distinct from p_user
     order by v.created_at desc, v.id desc limit 1;
    if found then
      update public.creator_attributions
         set last_creator_id = l.creator_id, last_touch_at = l.created_at, last_source = l.source
       where client_id = p_user and last_touch_at < l.created_at;
    end if;
  end if;
end $$;

-- ===================== visitor and customer functions =====================
create or replace function public.creator_track_visit(p_ref text, p_visitor uuid, p_source text default null, p_path text default null)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_ref text := upper(btrim(coalesce(p_ref, '')));
  h json; v_ua text; v_ip text; v_hash text; c public.creators; v_uid uuid := auth.uid();
begin
  if p_visitor is null or v_ref !~ '^[A-Z][A-Z0-9]{2,19}$' then return; end if;
  begin
    h := nullif(current_setting('request.headers', true), '')::json;
  exception when others then h := null;
  end;
  v_ua := lower(coalesce(h ->> 'user-agent', ''));
  if v_ua = '' or v_ua ~ '(bot|crawl|spider|slurp|headless|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|scrapy|httpclient|okhttp|axios|node-fetch|go-http|java/|lighthouse|pingdom|uptime|monitor|phantom|selenium|puppeteer|playwright)' then
    return;
  end if;
  select * into c from public.creators where ref_code = v_ref;
  if not found or not public.creator_link_active(c) then return; end if;
  if v_uid is not null and (v_uid = c.user_id or public.is_admin()) then return; end if;
  v_ip := nullif(btrim(coalesce(h ->> 'cf-connecting-ip', h ->> 'x-real-ip', split_part(coalesce(h ->> 'x-forwarded-for', ''), ',', 1))), '');
  if v_ip is not null then
    v_hash := encode(sha256(convert_to(v_ip || ':' || (select ip_salt from public.creator_private where id = 1), 'UTF8')), 'hex');
  end if;
  perform pg_advisory_xact_lock(hashtextextended(c.id::text || coalesce(v_hash, p_visitor::text), 0));
  -- The same browser or the same network address counts once per 30 minutes.
  if exists (
    select 1 from public.creator_visits v
     where v.creator_id = c.id and v.created_at > now() - interval '30 minutes'
       and (v.visitor_key = p_visitor or (v_hash is not null and v.ip_hash = v_hash))
  ) then
    if v_uid is not null then
      update public.creator_visits set client_id = v_uid where visitor_key = p_visitor and client_id is null;
      perform public.creator_resolve(v_uid);
    end if;
    return;
  end if;
  insert into public.creator_visits (creator_id, visitor_key, client_id, source, landing_path, ip_hash)
  values (c.id, p_visitor, v_uid, nullif(left(btrim(coalesce(p_source, '')), 120), ''), nullif(left(btrim(coalesce(p_path, '')), 200), ''), v_hash);
  if v_uid is not null then perform public.creator_resolve(v_uid); end if;
end $$;

create or replace function public.creator_attach(p_visitor uuid default null) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_uid uuid := auth.uid(); v_meta uuid;
begin
  if v_uid is null then raise exception 'CR_AUTH'; end if;
  if public.is_admin() then return false; end if;
  begin
    select (raw_user_meta_data ->> 'cr_visitor')::uuid into v_meta from auth.users where id = v_uid;
  exception when others then v_meta := null;
  end;
  update public.creator_visits set client_id = v_uid
   where client_id is null and visitor_key in (select k from unnest(array[p_visitor, v_meta]) k where k is not null);
  perform public.creator_resolve(v_uid);
  return exists (select 1 from public.creator_attributions where client_id = v_uid);
end $$;

create or replace function public.creator_check_code(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare c public.creators; v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'CR_AUTH'; end if;
  select * into c from public.creators where discount_code = upper(btrim(coalesce(p_code, '')));
  if not found or not public.creator_code_active(c) or c.user_id is not distinct from v_uid then
    return jsonb_build_object('ok', false);
  end if;
  return jsonb_build_object('ok', true, 'percent', c.discount_percent);
end $$;

create or replace function public.creator_use_code(p_request_number text, p_code text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_uid uuid := auth.uid(); r record; c public.creators; v_owner uuid; v_reg timestamptz;
begin
  if v_uid is null then raise exception 'CR_AUTH'; end if;
  select id, created_at into r from public.requests where request_number = p_request_number and client_id = v_uid;
  if not found then raise exception 'CR_NOT_FOUND'; end if;
  if r.created_at < now() - interval '30 minutes' then raise exception 'CR_CODE_LATE'; end if;
  select * into c from public.creators where discount_code = upper(btrim(coalesce(p_code, '')));
  if not found or not public.creator_code_active(c) then raise exception 'CR_CODE_INVALID'; end if;
  if c.user_id is not distinct from v_uid or public.is_admin() then raise exception 'CR_CODE_SELF'; end if;
  if exists (select 1 from public.creator_requests where request_id = r.id and discount_code is not null) then raise exception 'CR_CODE_USED'; end if;
  select creator_id into v_owner from public.creator_attributions where client_id = v_uid;
  if v_owner is null then
    select created_at into v_reg from public.profiles where id = v_uid;
    if v_reg is null then raise exception 'CR_NOT_FOUND'; end if;
    insert into public.creator_attributions (client_id, creator_id, method, new_account, first_creator_id, first_touch_at, first_source,
                                             last_creator_id, last_touch_at, last_source, registered_at)
    values (v_uid, c.id, 'code', v_reg >= now() - make_interval(days => c.attribution_days), c.id, now(), 'code', c.id, now(), 'code', v_reg)
    on conflict (client_id) do nothing;
    select creator_id into v_owner from public.creator_attributions where client_id = v_uid;
  end if;
  insert into public.creator_requests (request_id, client_id, creator_id, code_creator_id, discount_code, discount_percent)
  values (r.id, v_uid, v_owner, c.id, c.discount_code, c.discount_percent)
  on conflict (request_id) do update set code_creator_id = excluded.code_creator_id, discount_code = excluded.discount_code, discount_percent = excluded.discount_percent;
  return jsonb_build_object('percent', c.discount_percent);
end $$;

-- A new request from a creator's customer is recorded for that creator. Never blocks the request itself.
create or replace function public.creator_on_request() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_creator uuid;
begin
  begin
    perform public.creator_resolve(new.client_id);
    select a.creator_id into v_creator
      from public.creator_attributions a join public.creators c on c.id = a.creator_id
     where a.client_id = new.client_id and c.user_id is distinct from new.client_id;
    if v_creator is not null then
      insert into public.creator_requests (request_id, client_id, creator_id) values (new.id, new.client_id, v_creator)
      on conflict (request_id) do nothing;
    end if;
  exception when others then
    raise warning 'creator request link failed: %', sqlerrm;
  end;
  return new;
end $$;
create trigger creator_request_created after insert on public.requests for each row execute function public.creator_on_request();

-- ===================== payments: only an admin confirms, and every confirmation is recorded =====================
create or replace function public.creator_payment_guard() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'UPDATE' then
    new.confirmed_at := old.confirmed_at;
    new.confirmed_by := old.confirmed_by;
  else
    new.confirmed_at := null;
    new.confirmed_by := null;
  end if;
  if new.status = 'paid' and (tg_op = 'INSERT' or old.status is distinct from 'paid') then
    if auth.uid() is not null and not public.is_admin() then raise exception 'CR_FORBIDDEN'; end if;
    if new.amount is null or new.amount <= 0 then raise exception 'CR_AMOUNT'; end if;
    new.confirmed_at := now();
    new.confirmed_by := auth.uid();
  end if;
  return new;
end $$;
create trigger creator_payment_guard before insert or update on public.payments for each row execute function public.creator_payment_guard();

create or replace function public.creator_payment_sync() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_creator uuid; v_pct numeric; v_request uuid;
begin
  if tg_op = 'DELETE' then
    update public.creator_sales set status = 'void', reversed_at = now(), reversed_by = auth.uid()
     where payment_id = old.id and status = 'confirmed' returning creator_id into v_creator;
    if found then perform public.creator_log('sale_voided', v_creator, old.id::text, jsonb_build_object('reason', 'payment_deleted')); end if;
    return old;
  end if;
  if new.status = 'paid' and (tg_op = 'INSERT' or old.status is distinct from 'paid') then
    select a.creator_id, c.commission_percent into v_creator, v_pct
      from public.creator_attributions a join public.creators c on c.id = a.creator_id
     where a.client_id = new.client_id and c.user_id is distinct from new.client_id;
    if v_creator is not null then
      select request_id into v_request from public.projects where id = new.project_id;
      insert into public.creator_sales (payment_id, creator_id, client_id, project_id, request_id, amount, currency,
                                        commission_percent, commission_amount, status, confirmed_at, confirmed_by)
      values (new.id, v_creator, new.client_id, new.project_id, v_request, new.amount, new.currency,
              v_pct, round(new.amount * v_pct / 100, 2), 'confirmed', new.confirmed_at, new.confirmed_by)
      on conflict (payment_id) do update set status = 'confirmed', amount = excluded.amount, currency = excluded.currency,
        commission_percent = excluded.commission_percent, commission_amount = excluded.commission_amount,
        confirmed_at = excluded.confirmed_at, confirmed_by = excluded.confirmed_by, reversed_at = null, reversed_by = null;
    end if;
    perform public.creator_log('payment_confirmed', v_creator, new.id::text,
      jsonb_build_object('client_id', new.client_id, 'amount', new.amount, 'currency', new.currency, 'method', new.method));
  elsif tg_op = 'UPDATE' and old.status = 'paid' and new.status is distinct from 'paid' then
    update public.creator_sales
       set status = case when new.status = 'refunded' then 'refunded' else 'void' end, reversed_at = now(), reversed_by = auth.uid()
     where payment_id = new.id and status = 'confirmed' returning creator_id into v_creator;
    perform public.creator_log('payment_reversed', v_creator, new.id::text,
      jsonb_build_object('client_id', new.client_id, 'amount', new.amount, 'new_status', new.status));
  elsif tg_op = 'UPDATE' and new.status = 'paid' and new.amount is distinct from old.amount then
    update public.creator_sales set amount = new.amount, commission_amount = round(new.amount * commission_percent / 100, 2)
     where payment_id = new.id and status = 'confirmed' returning creator_id into v_creator;
    perform public.creator_log('payment_amount_changed', v_creator, new.id::text, jsonb_build_object('from', old.amount, 'to', new.amount));
  end if;
  return new;
end $$;
create trigger creator_payment_sync after insert or update or delete on public.payments for each row execute function public.creator_payment_sync();

-- ===================== creator: own dashboard only, never any money =====================
create or replace function public.creator_claim(p_token text) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_uid uuid := auth.uid(); v_creator uuid; v_bound uuid;
begin
  if v_uid is null then raise exception 'CR_AUTH'; end if;
  if public.is_admin() then raise exception 'CR_ADMIN_ACCOUNT'; end if;
  if p_token is null or length(p_token) <> 64 then raise exception 'CR_LINK_INVALID'; end if;
  select creator_id into v_creator from public.creator_access
   where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') and expires_at > now() for update;
  if v_creator is null then raise exception 'CR_LINK_INVALID'; end if;
  if exists (select 1 from public.creators where user_id = v_uid and id <> v_creator) then raise exception 'CR_ALREADY_CREATOR'; end if;
  select user_id into v_bound from public.creators where id = v_creator for update;
  if v_bound is not null and v_bound <> v_uid then raise exception 'CR_LINK_INVALID'; end if;
  update public.creators set user_id = v_uid, claimed_at = now(), updated_at = now() where id = v_creator;
  delete from public.creator_access where creator_id = v_creator;
  perform public.creator_log('access_claimed', v_creator, v_uid::text, '{}'::jsonb);
  return true;
end $$;

create or replace function public.creator_my_dashboard() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_uid uuid := auth.uid(); c public.creators; v_customers jsonb; v_series jsonb; v_today date := (now() at time zone 'Africa/Cairo')::date;
begin
  if v_uid is null then raise exception 'CR_AUTH'; end if;
  select * into c from public.creators where user_id = v_uid;
  if not found then return null; end if;

  select coalesce(jsonb_agg(x.j order by x.registered_at desc), '[]'::jsonb) into v_customers from (
    select a.registered_at, jsonb_build_object(
      'ref', 'C-' || upper(substr(md5(a.client_id::text || c.id::text), 1, 6)),
      'registered_at', a.registered_at,
      'client_status', case when coalesce(p.account_status, 'active') = 'active' then 'active' else 'suspended' end,
      'request_status', coalesce((
        select case
                 when rq.status = 'rejected' then 'rejected'
                 when pj.status in ('completed', 'delivered') then 'completed'
                 when pj.id is not null or rq.status in ('approved', 'converted') then 'in_progress'
                 when rq.status in ('under_review', 'quoted') then 'under_review'
                 else 'new' end
          from public.creator_requests cr join public.requests rq on rq.id = cr.request_id
          left join lateral (select pj0.id, pj0.status from public.projects pj0 where pj0.request_id = rq.id order by pj0.created_at desc limit 1) pj on true
         where cr.creator_id = c.id and cr.client_id = a.client_id
         order by rq.created_at desc limit 1), 'none'),
      'payment_status', case
         when exists (select 1 from public.creator_sales s where s.creator_id = c.id and s.client_id = a.client_id and s.status = 'confirmed') then 'confirmed'
         when exists (select 1 from public.payments pm where pm.client_id = a.client_id and pm.status = 'pending_payment') then 'pending'
         when exists (select 1 from public.creator_sales s where s.creator_id = c.id and s.client_id = a.client_id and s.status = 'refunded') then 'refunded'
         else 'unpaid' end
    ) as j
    from public.creator_attributions a left join public.profiles p on p.id = a.client_id
    where a.creator_id = c.id and a.client_id <> v_uid
    order by a.registered_at desc limit 500
  ) x;

  select coalesce(jsonb_agg(jsonb_build_object(
      'day', d::date,
      'visits', (select count(*) from public.creator_visits v where v.creator_id = c.id and v.client_id is distinct from v_uid and (v.created_at at time zone 'Africa/Cairo')::date = d::date),
      'registered', (select count(*) from public.creator_attributions a where a.creator_id = c.id and a.new_account and a.client_id <> v_uid and (a.created_at at time zone 'Africa/Cairo')::date = d::date),
      'paid', (select count(distinct s.client_id) from public.creator_sales s where s.creator_id = c.id and s.status = 'confirmed' and (s.confirmed_at at time zone 'Africa/Cairo')::date = d::date)
    ) order by d), '[]'::jsonb) into v_series
  from generate_series(v_today - 29, v_today, interval '1 day') d;

  return jsonb_build_object(
    'creator', jsonb_build_object(
      'name', c.name, 'platform', c.platform, 'status', c.status, 'ref_code', c.ref_code, 'discount_code', c.discount_code,
      'discount_percent', c.discount_percent, 'attribution_days', c.attribution_days,
      'link_active', public.creator_link_active(c), 'code_active', public.creator_code_active(c)),
    'totals', jsonb_build_object(
      'visits', (select count(*) from public.creator_visits v where v.creator_id = c.id and v.client_id is distinct from v_uid),
      'requests', (select count(*) from public.creator_requests r where r.creator_id = c.id and r.client_id <> v_uid),
      'registered', (select count(*) from public.creator_attributions a where a.creator_id = c.id and a.new_account and a.client_id <> v_uid),
      'paid', (select count(distinct s.client_id) from public.creator_sales s where s.creator_id = c.id and s.status = 'confirmed')),
    'customers', v_customers,
    'series', v_series,
    'generated_at', now());
end $$;

-- ===================== admin functions (each one checks is_admin and writes the audit log) =====================
create or replace function public.creator_admin_suggest(p_name text, p_discount numeric) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare g record;
begin
  perform public.creator_require_admin();
  if p_name is null or length(btrim(p_name)) < 2 then return jsonb_build_object('ref_code', null, 'discount_code', null); end if;
  select * into g from public.creator_gen(p_name, p_discount);
  return jsonb_build_object('ref_code', g.o_ref, 'discount_code', g.o_code);
end $$;

create or replace function public.creator_admin_create(p_name text, p_social_url text, p_platform text, p_contact text, p_discount numeric,
  p_commission numeric, p_days int, p_status text, p_discount_code text default null, p_ref_code text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_code text := nullif(upper(btrim(coalesce(p_discount_code, ''))), '');
  v_ref text := nullif(upper(btrim(coalesce(p_ref_code, ''))), '');
  v_auto_code boolean; v_auto_ref boolean; g record; v_id uuid; v_con text; v_token text;
begin
  perform public.creator_require_admin();
  perform public.creator_validate(p_name, p_social_url, p_platform, p_contact, p_discount, p_commission, p_days);
  if p_status is null or p_status not in ('active', 'suspended') then raise exception 'CR_STATUS'; end if;
  if v_code is not null and v_code !~ '^[A-Z][A-Z0-9]{2,23}$' then raise exception 'CR_CODE_FORMAT'; end if;
  if v_ref is not null and v_ref !~ '^[A-Z][A-Z0-9]{2,19}$' then raise exception 'CR_REF_FORMAT'; end if;
  v_auto_code := v_code is null;
  v_auto_ref := v_ref is null;
  for attempt in 1..10 loop
    if v_auto_code or v_auto_ref then
      select * into g from public.creator_gen(p_name, p_discount);
      if v_auto_code then v_code := g.o_code; end if;
      if v_auto_ref then v_ref := g.o_ref; end if;
    end if;
    begin
      insert into public.creators (name, social_url, platform, contact, discount_percent, commission_percent, attribution_days, status,
                                   ref_code, discount_code, created_by)
      values (btrim(p_name), nullif(btrim(coalesce(p_social_url, '')), ''), p_platform, nullif(btrim(coalesce(p_contact, '')), ''),
              round(p_discount, 2), round(p_commission, 2), p_days, p_status, v_ref, v_code, auth.uid())
      returning id into v_id;
      exit;
    exception when unique_violation then
      get stacked diagnostics v_con = constraint_name;
      if v_con = 'creators_discount_code_key' and not v_auto_code then raise exception 'CR_CODE_TAKEN'; end if;
      if v_con = 'creators_ref_code_key' and not v_auto_ref then raise exception 'CR_REF_TAKEN'; end if;
    end;
  end loop;
  if v_id is null then raise exception 'CR_CODE_TAKEN'; end if;
  v_token := public.creator_issue_access(v_id);
  perform public.creator_log('creator_created', v_id, v_id::text, jsonb_build_object('name', btrim(p_name), 'ref_code', v_ref,
    'discount_code', v_code, 'discount_percent', p_discount, 'commission_percent', p_commission, 'attribution_days', p_days, 'status', p_status));
  return jsonb_build_object('id', v_id, 'ref_code', v_ref, 'discount_code', v_code, 'access_token', v_token);
end $$;

create or replace function public.creator_admin_update(p_id uuid, p_name text, p_social_url text, p_platform text, p_contact text, p_discount numeric,
  p_commission numeric, p_days int, p_discount_code text, p_ref_code text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_code text := nullif(upper(btrim(coalesce(p_discount_code, ''))), '');
  v_ref text := nullif(upper(btrim(coalesce(p_ref_code, ''))), '');
  o public.creators; v_con text;
begin
  perform public.creator_require_admin();
  perform public.creator_validate(p_name, p_social_url, p_platform, p_contact, p_discount, p_commission, p_days);
  if v_code is null or v_code !~ '^[A-Z][A-Z0-9]{2,23}$' then raise exception 'CR_CODE_FORMAT'; end if;
  if v_ref is null or v_ref !~ '^[A-Z][A-Z0-9]{2,19}$' then raise exception 'CR_REF_FORMAT'; end if;
  select * into o from public.creators where id = p_id for update;
  if not found then raise exception 'CR_NOT_FOUND'; end if;
  begin
    update public.creators set name = btrim(p_name), social_url = nullif(btrim(coalesce(p_social_url, '')), ''), platform = p_platform,
      contact = nullif(btrim(coalesce(p_contact, '')), ''), discount_percent = round(p_discount, 2), commission_percent = round(p_commission, 2),
      attribution_days = p_days, discount_code = v_code, ref_code = v_ref, updated_at = now()
    where id = p_id;
  exception when unique_violation then
    get stacked diagnostics v_con = constraint_name;
    if v_con = 'creators_ref_code_key' then raise exception 'CR_REF_TAKEN'; end if;
    raise exception 'CR_CODE_TAKEN';
  end;
  perform public.creator_log('creator_updated', p_id, p_id::text, jsonb_build_object(
    'before', jsonb_build_object('name', o.name, 'social_url', o.social_url, 'platform', o.platform, 'contact', o.contact, 'discount_percent', o.discount_percent,
      'commission_percent', o.commission_percent, 'attribution_days', o.attribution_days, 'discount_code', o.discount_code, 'ref_code', o.ref_code),
    'after', jsonb_build_object('name', btrim(p_name), 'social_url', p_social_url, 'platform', p_platform, 'contact', p_contact, 'discount_percent', p_discount,
      'commission_percent', p_commission, 'attribution_days', p_days, 'discount_code', v_code, 'ref_code', v_ref)));
end $$;

create or replace function public.creator_admin_set_status(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_old text;
begin
  perform public.creator_require_admin();
  if p_status is null or p_status not in ('active', 'suspended') then raise exception 'CR_STATUS'; end if;
  select status into v_old from public.creators where id = p_id for update;
  if not found then raise exception 'CR_NOT_FOUND'; end if;
  if v_old = p_status then return; end if;
  update public.creators set status = p_status, updated_at = now() where id = p_id;
  perform public.creator_log(case when p_status = 'active' then 'creator_reactivated' else 'creator_suspended' end, p_id, p_id::text, jsonb_build_object('from', v_old, 'to', p_status));
end $$;

create or replace function public.creator_admin_set_link(p_id uuid, p_revoked boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_old boolean;
begin
  perform public.creator_require_admin();
  if p_revoked is null then raise exception 'CR_STATUS'; end if;
  select link_revoked into v_old from public.creators where id = p_id for update;
  if not found then raise exception 'CR_NOT_FOUND'; end if;
  if v_old = p_revoked then return; end if;
  update public.creators set link_revoked = p_revoked, updated_at = now() where id = p_id;
  perform public.creator_log(case when p_revoked then 'link_revoked' else 'link_restored' end, p_id, p_id::text, '{}'::jsonb);
end $$;

create or replace function public.creator_admin_new_access(p_id uuid) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_user uuid; v_token text;
begin
  perform public.creator_require_admin();
  select user_id into v_user from public.creators where id = p_id for update;
  if not found then raise exception 'CR_NOT_FOUND'; end if;
  update public.creators set user_id = null, claimed_at = null, updated_at = now() where id = p_id;
  v_token := public.creator_issue_access(p_id);
  perform public.creator_log('access_regenerated', p_id, p_id::text, jsonb_build_object('previous_user', v_user));
  return v_token;
end $$;

create or replace function public.creator_admin_revoke_access(p_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_user uuid;
begin
  perform public.creator_require_admin();
  select user_id into v_user from public.creators where id = p_id for update;
  if not found then raise exception 'CR_NOT_FOUND'; end if;
  update public.creators set user_id = null, claimed_at = null, updated_at = now() where id = p_id;
  delete from public.creator_access where creator_id = p_id;
  perform public.creator_log('access_revoked', p_id, p_id::text, jsonb_build_object('previous_user', v_user));
end $$;

create or replace function public.creator_admin_set_settings(p_link boolean, p_code boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare o public.creator_settings;
begin
  perform public.creator_require_admin();
  if p_link is null or p_code is null then raise exception 'CR_STATUS'; end if;
  select * into o from public.creator_settings where id = 1 for update;
  update public.creator_settings set suspend_disables_link = p_link, suspend_disables_code = p_code, updated_at = now(), updated_by = auth.uid() where id = 1;
  perform public.creator_log('settings_updated', null, null, jsonb_build_object(
    'before', jsonb_build_object('suspend_disables_link', o.suspend_disables_link, 'suspend_disables_code', o.suspend_disables_code),
    'after', jsonb_build_object('suspend_disables_link', p_link, 'suspend_disables_code', p_code)));
end $$;

create or replace function public.creator_admin_confirm_payment(p_payment uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_status text;
begin
  perform public.creator_require_admin();
  select status into v_status from public.payments where id = p_payment for update;
  if not found then raise exception 'CR_NOT_FOUND'; end if;
  if v_status = 'paid' then raise exception 'CR_ALREADY_PAID'; end if;
  update public.payments set status = 'paid' where id = p_payment;
end $$;

create or replace function public.creator_admin_set_cost(p_payment uuid, p_cost numeric) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_creator uuid; v_old numeric;
begin
  perform public.creator_require_admin();
  if p_cost is null or p_cost < 0 or p_cost > 9999999999 then raise exception 'CR_AMOUNT'; end if;
  select creator_id, cost into v_creator, v_old from public.creator_sales where payment_id = p_payment for update;
  if not found then raise exception 'CR_NOT_FOUND'; end if;
  update public.creator_sales set cost = round(p_cost, 2) where payment_id = p_payment;
  perform public.creator_log('sale_cost_set', v_creator, p_payment::text, jsonb_build_object('from', v_old, 'to', round(p_cost, 2)));
end $$;

create or replace function public.creator_admin_overview(p_from timestamptz default null, p_to timestamptz default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_from timestamptz := coalesce(p_from, '-infinity'::timestamptz);
  v_to timestamptz := coalesce(p_to, 'infinity'::timestamptz);
  v_rows jsonb; v_series jsonb; s_to date; s_from date;
begin
  perform public.creator_require_admin();
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'visits', (select count(*) from public.creator_visits v where v.creator_id = c.id and v.client_id is distinct from c.user_id and v.created_at >= v_from and v.created_at < v_to),
    'visitors', (select count(distinct v.visitor_key) from public.creator_visits v where v.creator_id = c.id and v.client_id is distinct from c.user_id and v.created_at >= v_from and v.created_at < v_to),
    'registered', (select count(*) from public.creator_attributions a where a.creator_id = c.id and a.new_account and a.client_id is distinct from c.user_id and a.created_at >= v_from and a.created_at < v_to),
    'customers', (select count(*) from public.creator_attributions a where a.creator_id = c.id and a.client_id is distinct from c.user_id and a.created_at >= v_from and a.created_at < v_to),
    'requests', (select count(*) from public.creator_requests r where r.creator_id = c.id and r.client_id is distinct from c.user_id and r.created_at >= v_from and r.created_at < v_to),
    'code_requests', (select count(*) from public.creator_requests r where r.code_creator_id = c.id and r.created_at >= v_from and r.created_at < v_to),
    'paid_customers', (select count(distinct s.client_id) from public.creator_sales s where s.creator_id = c.id and s.status = 'confirmed' and s.confirmed_at >= v_from and s.confirmed_at < v_to),
    'sales', (select coalesce(sum(s.amount), 0) from public.creator_sales s where s.creator_id = c.id and s.status = 'confirmed' and s.confirmed_at >= v_from and s.confirmed_at < v_to),
    'commission', (select coalesce(sum(s.commission_amount), 0) from public.creator_sales s where s.creator_id = c.id and s.status = 'confirmed' and s.confirmed_at >= v_from and s.confirmed_at < v_to),
    'cost', (select coalesce(sum(s.cost), 0) from public.creator_sales s where s.creator_id = c.id and s.status = 'confirmed' and s.confirmed_at >= v_from and s.confirmed_at < v_to),
    'refunded', (select coalesce(sum(s.amount), 0) from public.creator_sales s where s.creator_id = c.id and s.status = 'refunded' and s.reversed_at >= v_from and s.reversed_at < v_to)
  )), '[]'::jsonb) into v_rows from public.creators c;

  s_to := (least(coalesce(p_to - interval '1 second', now()), now()) at time zone 'Africa/Cairo')::date;
  s_from := greatest((coalesce(p_from, now() - interval '29 days') at time zone 'Africa/Cairo')::date, s_to - 365);
  select coalesce(jsonb_agg(jsonb_build_object(
      'day', d::date,
      'visits', (select count(*) from public.creator_visits v join public.creators c on c.id = v.creator_id where v.client_id is distinct from c.user_id and (v.created_at at time zone 'Africa/Cairo')::date = d::date),
      'registered', (select count(*) from public.creator_attributions a join public.creators c on c.id = a.creator_id where a.new_account and a.client_id is distinct from c.user_id and (a.created_at at time zone 'Africa/Cairo')::date = d::date),
      'paid', (select count(distinct s.client_id) from public.creator_sales s where s.status = 'confirmed' and (s.confirmed_at at time zone 'Africa/Cairo')::date = d::date)
    ) order by d), '[]'::jsonb) into v_series
  from generate_series(s_from, s_to, interval '1 day') d;

  return jsonb_build_object('creators', v_rows, 'series', v_series);
end $$;

create or replace function public.creator_admin_detail(p_creator uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c public.creators; v_customers jsonb; v_payments jsonb; v_sources jsonb; v_access jsonb;
begin
  perform public.creator_require_admin();
  select * into c from public.creators where id = p_creator;
  if not found then raise exception 'CR_NOT_FOUND'; end if;

  select coalesce(jsonb_agg(x.j order by x.created_at desc), '[]'::jsonb) into v_customers from (
    select a.created_at, jsonb_build_object(
      'client_id', a.client_id, 'name', p.full_name, 'customer_number', p.customer_number,
      'client_status', case when coalesce(p.account_status, 'active') = 'active' then 'active' else 'suspended' end,
      'registered_at', a.registered_at, 'attributed_at', a.created_at, 'method', a.method, 'new_account', a.new_account,
      'first_creator', (select name from public.creators where id = a.first_creator_id), 'first_touch_at', a.first_touch_at, 'first_source', a.first_source,
      'last_creator', (select name from public.creators where id = a.last_creator_id), 'last_touch_at', a.last_touch_at, 'last_source', a.last_source,
      'requests', (select count(*) from public.creator_requests cr where cr.creator_id = c.id and cr.client_id = a.client_id),
      'discount_code', (select cr.discount_code from public.creator_requests cr where cr.client_id = a.client_id and cr.discount_code is not null order by cr.created_at desc limit 1),
      'request_status', coalesce((
        select case
                 when rq.status = 'rejected' then 'rejected'
                 when pj.status in ('completed', 'delivered') then 'completed'
                 when pj.id is not null or rq.status in ('approved', 'converted') then 'in_progress'
                 when rq.status in ('under_review', 'quoted') then 'under_review'
                 else 'new' end
          from public.creator_requests cr join public.requests rq on rq.id = cr.request_id
          left join lateral (select pj0.id, pj0.status from public.projects pj0 where pj0.request_id = rq.id order by pj0.created_at desc limit 1) pj on true
         where cr.creator_id = c.id and cr.client_id = a.client_id
         order by rq.created_at desc limit 1), 'none'),
      'payment_status', case
         when exists (select 1 from public.creator_sales s where s.creator_id = c.id and s.client_id = a.client_id and s.status = 'confirmed') then 'confirmed'
         when exists (select 1 from public.payments pm where pm.client_id = a.client_id and pm.status = 'pending_payment') then 'pending'
         when exists (select 1 from public.creator_sales s where s.creator_id = c.id and s.client_id = a.client_id and s.status = 'refunded') then 'refunded'
         else 'unpaid' end,
      'paid_total', (select coalesce(sum(s.amount), 0) from public.creator_sales s where s.creator_id = c.id and s.client_id = a.client_id and s.status = 'confirmed')
    ) as j
    from public.creator_attributions a left join public.profiles p on p.id = a.client_id
    where a.creator_id = c.id and a.client_id is distinct from c.user_id
    order by a.created_at desc limit 1000
  ) x;

  select coalesce(jsonb_agg(x.j order by x.created_at desc), '[]'::jsonb) into v_payments from (
    select pm.created_at, jsonb_build_object(
      'payment_id', pm.id, 'client_id', pm.client_id, 'client_name', p.full_name, 'project', pj.title,
      'amount', pm.amount, 'currency', pm.currency, 'method', pm.method, 'status', pm.status, 'created_at', pm.created_at,
      'confirmed_at', pm.confirmed_at, 'confirmed_by', (select full_name from public.profiles where id = pm.confirmed_by),
      'commission_percent', s.commission_percent, 'commission_amount', s.commission_amount, 'cost', s.cost, 'sale_status', s.status
    ) as j
    from public.payments pm
    join public.creator_attributions a on a.client_id = pm.client_id and a.creator_id = c.id and a.client_id is distinct from c.user_id
    left join public.profiles p on p.id = pm.client_id
    left join public.projects pj on pj.id = pm.project_id
    left join public.creator_sales s on s.payment_id = pm.id
    order by pm.created_at desc limit 500
  ) x;

  select coalesce(jsonb_agg(x.j order by x.created_at desc), '[]'::jsonb) into v_sources from (
    select v.created_at, jsonb_build_object('at', v.created_at, 'creator', cc.name, 'source', v.source, 'path', v.landing_path,
      'client_name', p.full_name, 'own', v.creator_id = c.id) as j
    from public.creator_visits v join public.creators cc on cc.id = v.creator_id left join public.profiles p on p.id = v.client_id
    where v.creator_id = c.id
       or v.client_id in (select a.client_id from public.creator_attributions a where a.creator_id = c.id)
    order by v.created_at desc limit 200
  ) x;

  select jsonb_build_object('pending', true, 'issued_at', a.issued_at, 'expires_at', a.expires_at) into v_access
    from public.creator_access a where a.creator_id = c.id;

  return jsonb_build_object('customers', v_customers, 'payments', v_payments, 'sources', v_sources,
    'access', coalesce(v_access, jsonb_build_object('pending', false)),
    'account_name', (select full_name from public.profiles where id = c.user_id));
end $$;

-- ===================== who may call what =====================
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'creator\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;
grant execute on function public.creator_track_visit(text, uuid, text, text) to anon, authenticated;
grant execute on function public.creator_attach(uuid), public.creator_check_code(text), public.creator_use_code(text, text),
  public.creator_claim(text), public.creator_my_dashboard(),
  public.creator_admin_suggest(text, numeric),
  public.creator_admin_create(text, text, text, text, numeric, numeric, int, text, text, text),
  public.creator_admin_update(uuid, text, text, text, text, numeric, numeric, int, text, text),
  public.creator_admin_set_status(uuid, text), public.creator_admin_set_link(uuid, boolean),
  public.creator_admin_new_access(uuid), public.creator_admin_revoke_access(uuid),
  public.creator_admin_set_settings(boolean, boolean), public.creator_admin_confirm_payment(uuid),
  public.creator_admin_set_cost(uuid, numeric), public.creator_admin_overview(timestamptz, timestamptz),
  public.creator_admin_detail(uuid) to authenticated;
