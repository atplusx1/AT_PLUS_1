-- ===== Package details =====
alter table public.packages
  add column if not exists support_days integer,
  add column if not exists delivery_days_max integer,
  add column if not exists price_from boolean not null default false,
  add column if not exists badge_ar text,
  add column if not exists badge_en text,
  add column if not exists cta_ar text,
  add column if not exists cta_en text,
  add column if not exists not_included jsonb not null default '[]'::jsonb,
  add column if not exists not_included_en jsonb not null default '[]'::jsonb,
  add column if not exists features_key jsonb not null default '[]'::jsonb;

-- ===== Promotions (campaigns) =====
create table public.package_promotions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  title_ar text,
  title_en text,
  description_ar text,
  description_en text,
  badge_ar text,
  badge_en text,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_active boolean not null default true,
  show_banner boolean not null default true,
  countdown text not null default 'both' check (countdown in ('off','banner','cards','both')),
  accent text not null default 'violet' check (accent in ('violet','cyan','amber','rose','emerald')),
  style text not null default 'gradient' check (style in ('gradient','outline')),
  max_orders integer check (max_orders is null or max_orders > 0),
  orders_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);
grant select, insert, update, delete on public.package_promotions to authenticated;
grant all on public.package_promotions to service_role;
alter table public.package_promotions enable row level security;
create policy "package_promotions_admin" on public.package_promotions for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.package_promotion_items (
  id uuid primary key default gen_random_uuid(),
  promotion_id uuid not null references public.package_promotions(id) on delete cascade,
  package_id uuid not null references public.packages(id) on delete cascade,
  promo_price numeric not null check (promo_price > 0),
  created_at timestamptz not null default now(),
  unique (promotion_id, package_id)
);
create index package_promotion_items_package_idx on public.package_promotion_items (package_id);
grant select, insert, update, delete on public.package_promotion_items to authenticated;
grant all on public.package_promotion_items to service_role;
alter table public.package_promotion_items enable row level security;
create policy "package_promotion_items_admin" on public.package_promotion_items for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ===== Add-on services =====
create table public.package_addons (
  id uuid primary key default gen_random_uuid(),
  title_ar text not null,
  title_en text,
  price numeric not null check (price >= 0),
  price_from boolean not null default false,
  currency text not null default 'EGP',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.package_addons to anon;
grant select, insert, update, delete on public.package_addons to authenticated;
grant all on public.package_addons to service_role;
alter table public.package_addons enable row level security;
create policy "package_addons_read" on public.package_addons for select to anon, authenticated using (is_published or public.is_admin());
create policy "package_addons_admin_insert" on public.package_addons for insert to authenticated with check (public.is_admin());
create policy "package_addons_admin_update" on public.package_addons for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "package_addons_admin_delete" on public.package_addons for delete to authenticated using (public.is_admin());

-- ===== Price change log =====
create table public.package_price_log (
  id uuid primary key default gen_random_uuid(),
  package_id uuid,
  package_name text not null,
  field text not null,
  old_value numeric,
  new_value numeric,
  note text,
  changed_by uuid,
  created_at timestamptz not null default now()
);
create index package_price_log_created_idx on public.package_price_log (created_at desc);
grant select on public.package_price_log to authenticated;
grant all on public.package_price_log to service_role;
alter table public.package_price_log enable row level security;
create policy "package_price_log_admin_read" on public.package_price_log for select to authenticated using (public.is_admin());

create or replace function public.package_price_audit() returns trigger
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  if tg_op = 'INSERT' then
    if new.price is not null then
      insert into public.package_price_log (package_id, package_name, field, old_value, new_value, changed_by)
      values (new.id, new.name, 'price', null, new.price, auth.uid());
    end if;
    return new;
  end if;
  if new.price is distinct from old.price then
    insert into public.package_price_log (package_id, package_name, field, old_value, new_value, changed_by)
    values (new.id, new.name, 'price', old.price, new.price, auth.uid());
  end if;
  if new.points_price is distinct from old.points_price then
    insert into public.package_price_log (package_id, package_name, field, old_value, new_value, changed_by)
    values (new.id, new.name, 'points_price', old.points_price, new.points_price, auth.uid());
  end if;
  if new.discount_percent is distinct from old.discount_percent then
    insert into public.package_price_log (package_id, package_name, field, old_value, new_value, changed_by)
    values (new.id, new.name, 'discount_percent', old.discount_percent, new.discount_percent, auth.uid());
  end if;
  return new;
end $$;
create trigger package_price_audit after insert or update on public.packages
for each row execute function public.package_price_audit();

-- A promotional price must sit below the package's approved regular price.
create or replace function public.package_promo_item_check() returns trigger
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare k public.packages;
begin
  select * into k from public.packages where id = new.package_id;
  if k.price is null or new.promo_price >= k.price then
    raise exception 'PROMO_NOT_BELOW';
  end if;
  return new;
end $$;
create trigger package_promo_item_check before insert or update on public.package_promotion_items
for each row execute function public.package_promo_item_check();

create or replace function public.package_promo_item_audit() returns trigger
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  v_pkg uuid := coalesce(new.package_id, old.package_id);
  v_promo uuid := coalesce(new.promotion_id, old.promotion_id);
  v_name text;
  v_note text;
begin
  select name into v_name from public.packages where id = v_pkg;
  select name into v_note from public.package_promotions where id = v_promo;
  if v_name is null then return coalesce(new, old); end if;
  if tg_op = 'DELETE' then
    insert into public.package_price_log (package_id, package_name, field, old_value, new_value, note, changed_by)
    values (v_pkg, v_name, 'promo_price', old.promo_price, null, v_note, auth.uid());
    return old;
  end if;
  if tg_op = 'INSERT' or new.promo_price is distinct from old.promo_price then
    insert into public.package_price_log (package_id, package_name, field, old_value, new_value, note, changed_by)
    values (v_pkg, v_name, 'promo_price', case when tg_op = 'UPDATE' then old.promo_price end, new.promo_price, v_note, auth.uid());
  end if;
  return new;
end $$;
create trigger package_promo_item_audit after insert or update or delete on public.package_promotion_items
for each row execute function public.package_promo_item_audit();

create or replace function public.package_promotions_touch() returns trigger
language plpgsql set search_path to 'public', 'pg_temp' as $$
begin new.updated_at := now(); return new; end $$;
create trigger package_promotions_touch before update on public.package_promotions
for each row execute function public.package_promotions_touch();

-- ===== What visitors see: only offers that are live right now, by the server's clock =====
create or replace function public.pricing_public() returns jsonb
language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select jsonb_build_object(
    'now', now(),
    'offers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'title_ar', p.title_ar, 'title_en', p.title_en,
        'description_ar', p.description_ar, 'description_en', p.description_en,
        'badge_ar', p.badge_ar, 'badge_en', p.badge_en,
        'ends_at', p.ends_at,
        'show_banner', p.show_banner, 'countdown', p.countdown,
        'accent', p.accent, 'style', p.style,
        'remaining', case when p.max_orders is null then null else greatest(p.max_orders - p.orders_count, 0) end,
        'items', coalesce((
          select jsonb_agg(jsonb_build_object('package_id', i.package_id, 'promo_price', i.promo_price))
          from public.package_promotion_items i
          join public.packages k on k.id = i.package_id
          where i.promotion_id = p.id and coalesce(k.is_published, true) and k.price is not null and i.promo_price < k.price
        ), '[]'::jsonb)
      ) order by p.ends_at nulls last, p.created_at)
      from public.package_promotions p
      where p.is_active and p.starts_at <= now() and (p.ends_at is null or p.ends_at > now())
        and (p.max_orders is null or p.orders_count < p.max_orders)
    ), '[]'::jsonb)
  );
$$;
revoke all on function public.pricing_public() from public;
grant execute on function public.pricing_public() to anon, authenticated, service_role;

-- ===== Ordering a package: the price is always worked out here =====
alter table public.package_orders
  add column if not exists promotion_id uuid,
  add column if not exists regular_price numeric,
  add column if not exists addons jsonb not null default '[]'::jsonb;

drop function if exists public.website_package_order(uuid, text, text, text);
create or replace function public.website_package_order(
  p_package uuid, p_pay text, p_details text, p_request_key text,
  p_expected_price numeric default null, p_addons uuid[] default null)
returns jsonb
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  v uuid := auth.uid();
  k public.packages;
  o public.package_orders;
  v_points bigint := 0;
  v_price numeric;
  v_promo uuid;
  v_promo_price numeric;
  v_req uuid;
  v_num text;
  v_details text := nullif(left(trim(coalesce(p_details, '')), 3000), '');
  v_addons jsonb := '[]'::jsonb;
  v_addons_text text;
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
  if p_pay = 'cash' and k.price is not null then
    -- The best offer that is live at this moment; the row is locked so a limited offer is never oversold.
    select p.id, i.promo_price into v_promo, v_promo_price
    from public.package_promotion_items i
    join public.package_promotions p on p.id = i.promotion_id
    where i.package_id = k.id and i.promo_price < k.price
      and p.is_active and p.starts_at <= now() and (p.ends_at is null or p.ends_at > now())
      and (p.max_orders is null or p.orders_count < p.max_orders)
    order by i.promo_price
    limit 1
    for update of p;
    if v_promo is not null and v_promo_price < v_price then
      v_price := v_promo_price;
    else
      v_promo := null;
    end if;
    if p_expected_price is not null and p_expected_price <> v_price then
      raise exception 'PKG_PRICE_CHANGED';
    end if;
  end if;
  if p_addons is not null and cardinality(p_addons) > 0 then
    select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'title', a.title_ar, 'price', a.price, 'price_from', a.price_from) order by a.sort_order),
                    '[]'::jsonb),
           string_agg(a.title_ar || ' (' || case when a.price_from then 'من ' else '' end || trim_scale(a.price) || ' ' || a.currency || ')', E'\n- ' order by a.sort_order)
    into v_addons, v_addons_text
    from public.package_addons a where a.id = any(p_addons) and a.is_published;
  end if;
  v_num := 'REQ-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  insert into public.requests (client_id, request_number, title, site_type, description, currency, package_id, status, specs)
  values (v, v_num, 'باقة ' || k.name, 'website',
    concat_ws(E'\n', 'طلب باقة: ' || k.name,
      case when p_pay = 'points' then 'الدفع: بالنقاط (' || v_points || ')'
           when v_price is null then 'الدفع: نقدًا'
           else 'الدفع: نقدًا — ' || trim_scale(v_price) || ' ' || k.currency || case when v_promo is not null then ' (سعر العرض)' else '' end end,
      case when v_addons_text is not null then E'خدمات إضافية مطلوبة:\n- ' || v_addons_text end,
      v_details),
    k.currency, k.id, 'new',
    jsonb_build_object('package', jsonb_build_object('id', k.id, 'name', k.name, 'pay_method', p_pay, 'price', v_price,
      'regular_price', k.price, 'promotion_id', v_promo, 'points', v_points, 'addons', v_addons)))
  returning id into v_req;
  insert into public.package_orders (user_id, package_id, package_name, request_id, pay_method, price, currency, points_paid, discount_percent, request_key, promotion_id, regular_price, addons)
  values (v, k.id, k.name, v_req, p_pay, v_price, k.currency, v_points, k.discount_percent, p_request_key, v_promo, k.price, v_addons)
  returning * into o;
  if v_promo is not null then
    update public.package_promotions set orders_count = orders_count + 1 where id = v_promo;
  end if;
  if v_points > 0 then
    perform public.at_point_apply(v, -v_points, 'redemption', o.id::text, 'باقة موقع: ' || k.name, null, 'pkg:' || o.id);
    begin
      perform public.referral_first_purchase(v, k.id);
    exception when others then
      raise warning 'referral purchase bonus failed: %', sqlerrm;
    end;
  end if;
  return jsonb_build_object('order_number', o.order_number, 'points', v_points, 'request_number', v_num, 'price', v_price);
end $$;
revoke all on function public.website_package_order(uuid, text, text, text, numeric, uuid[]) from public, anon;
grant execute on function public.website_package_order(uuid, text, text, text, numeric, uuid[]) to authenticated;

-- ===== The add-on services from the owner's price list =====
insert into public.package_addons (title_ar, title_en, price, price_from, sort_order) values
  ('صفحة إضافية', 'Extra page', 350, false, 1),
  ('إضافة اللغة الإنجليزية', 'English language version', 900, false, 2),
  ('كتابة محتوى احترافي للصفحات', 'Professional page copywriting', 500, true, 3),
  ('إضافة مدونة', 'Blog', 700, false, 4),
  ('ربط WhatsApp Business', 'WhatsApp Business integration', 300, false, 5),
  ('إعداد SEO متقدم', 'Advanced SEO setup', 1200, false, 6),
  ('إضافة 50 منتجًا للمتجر', '50 more store products', 500, false, 7),
  ('ربط بوابة دفع إضافية', 'Extra payment gateway', 800, true, 8),
  ('نظام حجز مواعيد', 'Appointment booking system', 1500, true, 9),
  ('صيانة شهرية', 'Monthly maintenance', 499, true, 10),
  ('تحديثات ومتابعة شهرية', 'Monthly updates and follow-up', 299, true, 11);