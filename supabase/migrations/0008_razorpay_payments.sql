-- =============================================================================
-- RestaurantPro — Phase 8 Razorpay Payment Gateway & Payment Tracking
-- Run AFTER 0001–0007 migrations.
-- Strictly additive & non-destructive: preserves all existing tables and rows.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Extend public.orders with Gateway Metadata
-- -----------------------------------------------------------------------------
alter table public.orders
  add column if not exists payment_method text not null default 'cod',
  add column if not exists payment_gateway_order_id text,
  add column if not exists payment_transaction_id text,
  add column if not exists payment_failed_reason text not null default '';

create index if not exists idx_orders_gateway_order_id
  on public.orders(payment_gateway_order_id)
  where payment_gateway_order_id is not null;

-- -----------------------------------------------------------------------------
-- 2. Dedicated Payment Attempts / Transactions Table (Tenant-Isolated)
-- -----------------------------------------------------------------------------
create table if not exists public.order_payments (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  customer_user_id uuid references public.profiles(id) on delete set null,
  gateway text not null default 'razorpay',
  gateway_order_id text not null,
  gateway_payment_id text,
  method text not null default '',
  amount_paise integer not null check (amount_paise >= 0),
  currency text not null default 'INR',
  status text not null default 'created'
    check (status in ('created', 'attempted', 'paid', 'failed', 'refunded')),
  failure_reason text not null default '',
  verified_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists idx_order_payments_gateway_order
  on public.order_payments(gateway_order_id);

create unique index if not exists idx_order_payments_gateway_payment
  on public.order_payments(gateway_payment_id)
  where gateway_payment_id is not null;

create index if not exists idx_order_payments_order_id
  on public.order_payments(order_id, created_at desc);

create index if not exists idx_order_payments_restaurant_id
  on public.order_payments(restaurant_id, status, created_at desc);

drop trigger if exists trg_order_payments_updated_at on public.order_payments;
create trigger trg_order_payments_updated_at
  before update on public.order_payments
  for each row execute function public.set_updated_at();

alter table public.order_payments enable row level security;

drop policy if exists "Customers read own order payments; staff reads restaurant payments" on public.order_payments;
create policy "Customers read own order payments; staff reads restaurant payments"
  on public.order_payments for select
  using (
    customer_user_id = auth.uid()
    or public.has_restaurant_role(
      restaurant_id,
      array['restaurant_admin', 'restaurant_manager', 'kitchen_staff']::public.app_role[]
    )
  );

grant select on public.order_payments to authenticated;

-- -----------------------------------------------------------------------------
-- 3. Secure RPC: Record a Razorpay Order Attempt (Customer-Owned Order Only)
-- -----------------------------------------------------------------------------
create or replace function public.create_razorpay_payment_attempt(
  p_order_id uuid,
  p_gateway_order_id text,
  p_amount_paise integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_order public.orders%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_order
  from public.orders o
  where o.id = p_order_id
    and o.customer_user_id = v_user_id
  for update;

  if not found then
    raise exception 'Order not found for this customer.';
  end if;

  if v_order.payment_status = 'paid' then
    raise exception 'This order has already been paid.';
  end if;

  if v_order.status = 'cancelled' then
    raise exception 'Cancelled orders cannot be paid.';
  end if;

  if (v_order.total_inr * 100) <> p_amount_paise then
    raise exception 'Payment amount mismatch.';
  end if;

  insert into public.order_payments (
    restaurant_id,
    order_id,
    customer_user_id,
    gateway,
    gateway_order_id,
    amount_paise,
    currency,
    status
  ) values (
    v_order.restaurant_id,
    v_order.id,
    v_user_id,
    'razorpay',
    p_gateway_order_id,
    p_amount_paise,
    'INR',
    'created'
  )
  on conflict (gateway_order_id) do nothing;

  update public.orders
  set payment_method = 'razorpay',
      payment_status = 'pending',
      payment_gateway_order_id = p_gateway_order_id,
      payment_failed_reason = ''
  where id = v_order.id
    and payment_status <> 'paid';
end;
$$;

grant execute on function public.create_razorpay_payment_attempt(uuid, text, integer) to authenticated;

-- -----------------------------------------------------------------------------
-- 4. Secure RPC: Confirm Verified Razorpay Payment (Idempotent)
-- -----------------------------------------------------------------------------
create or replace function public.confirm_razorpay_payment(
  p_order_id uuid,
  p_gateway_order_id text,
  p_gateway_payment_id text,
  p_amount_paise integer,
  p_method text default 'razorpay'
)
returns table (
  already_paid boolean,
  order_id uuid,
  order_ref text,
  total_inr integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_order public.orders%rowtype;
  v_now timestamptz := timezone('utc', now());
  v_clean_method text := coalesce(nullif(trim(p_method), ''), 'razorpay');
begin
  if v_user_id is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_order
  from public.orders o
  where o.id = p_order_id
    and o.customer_user_id = v_user_id
  for update;

  if not found then
    raise exception 'Order not found for this customer.';
  end if;

  if v_order.payment_status = 'paid' then
    return query select true, v_order.id, v_order.order_ref, v_order.total_inr;
    return;
  end if;

  if (v_order.total_inr * 100) <> p_amount_paise then
    raise exception 'Verified amount does not match order total.';
  end if;

  update public.order_payments
  set gateway_payment_id = p_gateway_payment_id,
      method = v_clean_method,
      status = 'paid',
      failure_reason = '',
      verified_at = v_now
  where gateway_order_id = p_gateway_order_id
    and order_id = v_order.id;

  update public.orders
  set payment_status = 'paid',
      paid_amount_inr = v_order.total_inr,
      payment_method = v_clean_method,
      payment_gateway_order_id = p_gateway_order_id,
      payment_transaction_id = p_gateway_payment_id,
      payment_failed_reason = '',
      payment_verified_at = v_now
  where id = v_order.id;

  return query select false, v_order.id, v_order.order_ref, v_order.total_inr;
end;
$$;

grant execute on function public.confirm_razorpay_payment(uuid, text, text, integer, text) to authenticated;

-- -----------------------------------------------------------------------------
-- 5. Secure RPC: Record Failed / Cancelled Razorpay Attempt (Allows Retry)
-- -----------------------------------------------------------------------------
create or replace function public.record_razorpay_payment_failure(
  p_order_id uuid,
  p_gateway_order_id text,
  p_reason text default 'Payment failed or cancelled by user'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_order public.orders%rowtype;
  v_reason text := left(coalesce(nullif(trim(p_reason), ''), 'Payment was not completed.'), 300);
begin
  if v_user_id is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_order
  from public.orders o
  where o.id = p_order_id
    and o.customer_user_id = v_user_id
  for update;

  if not found or v_order.payment_status = 'paid' then
    return;
  end if;

  update public.order_payments
  set status = 'failed',
      failure_reason = v_reason
  where gateway_order_id = p_gateway_order_id
    and order_id = v_order.id
    and status <> 'paid';

  update public.orders
  set payment_status = 'failed',
      payment_failed_reason = v_reason
  where id = v_order.id
    and payment_status <> 'paid';
end;
$$;

grant execute on function public.record_razorpay_payment_failure(uuid, text, text) to authenticated;

notify pgrst, 'reload schema';
