-- =============================================================================
-- RestaurantPro — Phase 8 Live Ordering, Payment Tracking & Atomic Order RPC
-- Run AFTER 0001–0006 migrations.
-- Strictly additive & non-destructive: preserves all existing tables and rows.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Payment Status Enum & Order Columns
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'payment_status') then
    create type public.payment_status as enum (
      'unpaid',
      'pending',
      'paid',
      'failed',
      'refunded'
    );
  end if;
end $$;

alter table public.orders
  add column if not exists payment_status public.payment_status not null default 'unpaid',
  add column if not exists paid_amount_inr integer not null default 0 check (paid_amount_inr >= 0),
  add column if not exists payment_verified_at timestamptz,
  add column if not exists idempotency_key text,
  add column if not exists status_reason text not null default '',
  add column if not exists accepted_at timestamptz,
  add column if not exists completed_at timestamptz,
  add column if not exists cancelled_at timestamptz;

-- Prevent duplicate submissions per customer & restaurant when idempotency_key is provided
create unique index if not exists idx_orders_idempotency
  on public.orders(restaurant_id, customer_user_id, idempotency_key)
  where idempotency_key is not null;

-- Index for customer & restaurant order lookups
create index if not exists idx_orders_payment_status
  on public.orders(restaurant_id, payment_status, status);

-- -----------------------------------------------------------------------------
-- 2. Coupon Validation Helper (read-only preview for authenticated customers)
-- -----------------------------------------------------------------------------
create or replace function public.preview_coupon_discount(
  p_restaurant_id uuid,
  p_coupon_code text,
  p_subtotal_inr integer
)
returns table (
  valid boolean,
  discount_inr integer,
  message text
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_coupon public.coupons%rowtype;
  v_code text := upper(trim(coalesce(p_coupon_code, '')));
  v_now timestamptz := timezone('utc', now());
  v_discount integer := 0;
begin
  if v_code = '' then
    return query select false, 0, 'Enter a coupon code.';
    return;
  end if;

  select * into v_coupon
  from public.coupons c
  where c.restaurant_id = p_restaurant_id
    and c.code = v_code
    and c.is_active = true
  limit 1;

  if not found then
    return query select false, 0, 'Coupon code not found or inactive.';
    return;
  end if;

  if v_coupon.starts_at is not null and v_coupon.starts_at > v_now then
    return query select false, 0, 'This coupon is not active yet.';
    return;
  end if;

  if v_coupon.ends_at is not null and v_coupon.ends_at < v_now then
    return query select false, 0, 'This coupon has expired.';
    return;
  end if;

  if v_coupon.usage_limit is not null and v_coupon.used_count >= v_coupon.usage_limit then
    return query select false, 0, 'This coupon has reached its usage limit.';
    return;
  end if;

  if p_subtotal_inr < v_coupon.min_order_inr then
    return query select false, 0, format('Minimum order of ₹%s required for this coupon.', v_coupon.min_order_inr);
    return;
  end if;

  if v_coupon.discount_type = 'percentage' then
    v_discount := floor((p_subtotal_inr * v_coupon.discount_value) / 100.0)::integer;
    if v_coupon.max_discount_inr is not null then
      v_discount := least(v_discount, v_coupon.max_discount_inr);
    end if;
  else
    v_discount := floor(v_coupon.discount_value)::integer;
  end if;

  v_discount := greatest(0, least(v_discount, p_subtotal_inr));
  return query select true, v_discount, format('Coupon %s applied (-₹%s).', v_code, v_discount);
end;
$$;

grant execute on function public.preview_coupon_discount(uuid, text, integer) to authenticated;

-- -----------------------------------------------------------------------------
-- 3. Atomic Customer Order Creation RPC
--    - Requires authenticated user (auth.uid() is not null)
--    - Recomputes all prices strictly from published + active menu_items
--    - Prevents cross-restaurant items, unavailable items & duplicate submissions
--    - Never marks an order paid (payment_status = 'unpaid', paid_amount_inr = 0)
-- -----------------------------------------------------------------------------
create or replace function public.place_customer_order(
  p_restaurant_id uuid,
  p_items jsonb,
  p_fulfillment public.fulfillment_type,
  p_customer_name text,
  p_customer_mobile text,
  p_delivery_address text default '',
  p_instructions text default '',
  p_coupon_code text default '',
  p_idempotency_key text default null
)
returns table (
  order_id uuid,
  order_ref text,
  subtotal_inr integer,
  discount_inr integer,
  delivery_fee_inr integer,
  total_inr integer,
  duplicate boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_rest public.restaurants%rowtype;
  v_settings public.restaurant_settings%rowtype;
  v_existing public.orders%rowtype;
  v_item_input jsonb;
  v_slug text;
  v_qty integer;
  v_menu_row public.menu_items%rowtype;
  v_subtotal integer := 0;
  v_discount integer := 0;
  v_delivery_fee integer := 0;
  v_total integer := 0;
  v_coupon public.coupons%rowtype;
  v_clean_code text := upper(trim(coalesce(p_coupon_code, '')));
  v_now timestamptz := timezone('utc', now());
  v_order_id uuid;
  v_order_ref text;
  v_idem text := nullif(trim(coalesce(p_idempotency_key, '')), '');
  v_seen_slugs text[] := array[]::text[];
begin
  if v_user_id is null then
    raise exception 'Authentication required to place an order.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty.';
  end if;

  -- Idempotency guard against duplicate submissions
  if v_idem is not null then
    select * into v_existing
    from public.orders o
    where o.restaurant_id = p_restaurant_id
      and o.customer_user_id = v_user_id
      and o.idempotency_key = v_idem
    limit 1;

    if found then
      return query select
        v_existing.id,
        v_existing.order_ref,
        v_existing.subtotal_inr,
        v_existing.discount_inr,
        v_existing.delivery_fee_inr,
        v_existing.total_inr,
        true;
      return;
    end if;
  end if;

  -- Verify active restaurant
  select * into v_rest
  from public.restaurants r
  where r.id = p_restaurant_id
    and r.status = 'active'
    and r.is_active = true;

  if not found then
    raise exception 'This restaurant is not accepting orders right now.';
  end if;

  -- Verify fulfillment settings
  select * into v_settings
  from public.restaurant_settings s
  where s.restaurant_id = p_restaurant_id;

  if p_fulfillment = 'delivery' and coalesce(v_settings.delivery_enabled, true) = false then
    raise exception 'Delivery is currently disabled for this restaurant.';
  end if;

  if p_fulfillment = 'takeaway' and coalesce(v_settings.takeaway_enabled, true) = false then
    raise exception 'Takeaway is currently disabled for this restaurant.';
  end if;

  -- Validate every line item strictly from authoritative DB menu_items
  for v_item_input in select * from jsonb_array_elements(p_items)
  loop
    v_slug := trim(coalesce(v_item_input ->> 'itemId', ''));
    if v_slug = '' then
      raise exception 'Invalid menu item identifier.';
    end if;

    if v_slug = any(v_seen_slugs) then
      raise exception 'Duplicate item in order request: %', v_slug;
    end if;
    v_seen_slugs := array_append(v_seen_slugs, v_slug);

    begin
      v_qty := (v_item_input ->> 'quantity')::integer;
    exception when others then
      raise exception 'Invalid item quantity.';
    end;

    if v_qty is null or v_qty < 1 or v_qty > 20 then
      raise exception 'Quantity must be between 1 and 20.';
    end if;

    select * into v_menu_row
    from public.menu_items m
    where m.restaurant_id = p_restaurant_id
      and m.slug = v_slug
      and m.is_published = true
      and m.is_active = true;

    if not found then
      raise exception 'Menu item "%" is not available at this restaurant.', v_slug;
    end if;

    if v_menu_row.availability = 'unavailable' then
      raise exception '"%" is currently sold out.', v_menu_row.name;
    end if;

    v_subtotal := v_subtotal + (v_menu_row.price_inr * v_qty);
  end loop;

  -- Validate & lock coupon atomically if provided
  if v_clean_code <> '' then
    select * into v_coupon
    from public.coupons c
    where c.restaurant_id = p_restaurant_id
      and c.code = v_clean_code
      and c.is_active = true
    for update;

    if not found then
      raise exception 'Invalid or inactive coupon code.';
    end if;

    if v_coupon.starts_at is not null and v_coupon.starts_at > v_now then
      raise exception 'This coupon is not active yet.';
    end if;

    if v_coupon.ends_at is not null and v_coupon.ends_at < v_now then
      raise exception 'This coupon has expired.';
    end if;

    if v_coupon.usage_limit is not null and v_coupon.used_count >= v_coupon.usage_limit then
      raise exception 'This coupon has reached its usage limit.';
    end if;

    if v_subtotal < v_coupon.min_order_inr then
      raise exception 'Minimum order of ₹% required for coupon %.', v_coupon.min_order_inr, v_clean_code;
    end if;

    if v_coupon.discount_type = 'percentage' then
      v_discount := floor((v_subtotal * v_coupon.discount_value) / 100.0)::integer;
      if v_coupon.max_discount_inr is not null then
        v_discount := least(v_discount, v_coupon.max_discount_inr);
      end if;
    else
      v_discount := floor(v_coupon.discount_value)::integer;
    end if;

    v_discount := greatest(0, least(v_discount, v_subtotal));

    update public.coupons
    set used_count = used_count + 1
    where id = v_coupon.id;
  end if;

  if p_fulfillment = 'delivery' then
    v_delivery_fee := coalesce(v_settings.delivery_fee_inr, 40);
  else
    v_delivery_fee := 0;
  end if;

  v_total := greatest(0, v_subtotal - v_discount + v_delivery_fee);
  v_order_ref := 'ORD-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  insert into public.orders (
    restaurant_id,
    order_ref,
    customer_user_id,
    customer_name,
    customer_mobile,
    fulfillment,
    delivery_address,
    instructions,
    coupon_code,
    subtotal_inr,
    discount_inr,
    delivery_fee_inr,
    total_inr,
    status,
    payment_status,
    paid_amount_inr,
    is_demo,
    idempotency_key
  ) values (
    p_restaurant_id,
    v_order_ref,
    v_user_id,
    trim(p_customer_name),
    trim(p_customer_mobile),
    p_fulfillment,
    case when p_fulfillment = 'delivery' then trim(coalesce(p_delivery_address, '')) else '' end,
    trim(coalesce(p_instructions, '')),
    v_clean_code,
    v_subtotal,
    v_discount,
    v_delivery_fee,
    v_total,
    'pending',
    'unpaid',
    0,
    false,
    v_idem
  )
  returning id into v_order_id;

  -- Snapshot item names and prices at purchase time
  for v_item_input in select * from jsonb_array_elements(p_items)
  loop
    v_slug := trim(v_item_input ->> 'itemId');
    v_qty := (v_item_input ->> 'quantity')::integer;

    select * into v_menu_row
    from public.menu_items m
    where m.restaurant_id = p_restaurant_id
      and m.slug = v_slug;

    insert into public.order_items (
      restaurant_id,
      order_id,
      menu_item_id,
      item_name_snapshot,
      unit_price_inr_snapshot,
      quantity,
      line_total_inr
    ) values (
      p_restaurant_id,
      v_order_id,
      v_menu_row.id,
      v_menu_row.name,
      v_menu_row.price_inr,
      v_qty,
      v_menu_row.price_inr * v_qty
    );
  end loop;

  return query select
    v_order_id,
    v_order_ref,
    v_subtotal,
    v_discount,
    v_delivery_fee,
    v_total,
    false;
end;
$$;

grant execute on function public.place_customer_order(
  uuid, jsonb, public.fulfillment_type, text, text, text, text, text, text
) to authenticated;

notify pgrst, 'reload schema';
