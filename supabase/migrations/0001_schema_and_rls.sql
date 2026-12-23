-- =============================================================================
-- RestaurantPro (Pista House Kurnool) — Phase 4 Core Schema & RLS Policies
-- Multi-restaurant ready: all restaurant-owned records reference restaurant_id.
-- Run this migration in Supabase SQL Editor or via Supabase CLI (`supabase db push`).
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Enums
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum (
      'platform_super_admin',
      'restaurant_admin',
      'restaurant_manager',
      'kitchen_staff',
      'customer'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'dietary_type') then
    create type public.dietary_type as enum ('veg', 'non-veg');
  end if;

  if not exists (select 1 from pg_type where typname = 'availability_status') then
    create type public.availability_status as enum ('available', 'limited', 'unavailable');
  end if;

  if not exists (select 1 from pg_type where typname = 'discount_type') then
    create type public.discount_type as enum ('percentage', 'fixed');
  end if;

  if not exists (select 1 from pg_type where typname = 'fulfillment_type') then
    create type public.fulfillment_type as enum ('delivery', 'takeaway');
  end if;

  if not exists (select 1 from pg_type where typname = 'order_status') then
    create type public.order_status as enum (
      'pending',
      'confirmed',
      'preparing',
      'ready',
      'completed',
      'cancelled'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'reservation_status') then
    create type public.reservation_status as enum (
      'pending',
      'confirmed',
      'seated',
      'completed',
      'cancelled'
    );
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- 2. Shared updated_at trigger helper
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. Tables
-- -----------------------------------------------------------------------------

-- 3.1 Restaurants (tenant root)
create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(trim(name)) >= 2),
  city text not null,
  state text not null,
  country text not null default 'India',
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3.2 User Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text not null default '',
  default_address text not null default '',
  -- Platform Super Admin flag: NEVER writable by customers or public signup
  is_super_admin boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3.3 Restaurant Staff & Roles (multi-restaurant scoped authorization)
create table if not exists public.restaurant_staff (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null check (role in ('restaurant_admin', 'restaurant_manager', 'kitchen_staff')),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (restaurant_id, user_id)
);

-- 3.4 Menu Categories
create table if not exists public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(trim(name)) >= 2),
  description text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (restaurant_id, slug)
);

-- 3.5 Menu Items
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  category_id uuid not null references public.menu_categories(id) on delete restrict,
  slug text not null check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(trim(name)) >= 2),
  description text not null default '',
  long_description text not null default '',
  price_inr integer not null check (price_inr >= 0 and price_inr <= 100000),
  dietary public.dietary_type not null default 'veg',
  availability public.availability_status not null default 'available',
  spice_level smallint check (spice_level is null or spice_level between 1 and 3),
  portion_size text not null default '',
  highlights text[] not null default '{}',
  serving_note text not null default '',
  image_url text not null default '',
  is_popular boolean not null default false,
  is_signature boolean not null default false,
  is_published boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (restaurant_id, slug)
);

-- 3.6 Promotions & Festival Offers
create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 2),
  description text not null default '',
  badge_label text not null default 'Special Offer',
  discount_type public.discount_type not null default 'percentage',
  discount_value numeric(10,2) not null check (discount_value >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (discount_type <> 'percentage' or discount_value <= 100),
  check (ends_at is null or starts_at is null or ends_at >= starts_at)
);

-- 3.7 Discount Coupons
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  code text not null check (code ~ '^[A-Z0-9_-]{3,32}$'),
  description text not null default '',
  discount_type public.discount_type not null default 'percentage',
  discount_value numeric(10,2) not null check (discount_value >= 0),
  min_order_inr integer not null default 0 check (min_order_inr >= 0),
  max_discount_inr integer check (max_discount_inr is null or max_discount_inr >= 0),
  usage_limit integer check (usage_limit is null or usage_limit >= 1),
  used_count integer not null default 0 check (used_count >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (restaurant_id, code),
  check (discount_type <> 'percentage' or discount_value <= 100),
  check (ends_at is null or starts_at is null or ends_at >= starts_at)
);

-- 3.8 Homepage Promotional Banners
create table if not exists public.homepage_banners (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 2),
  subtitle text not null default '',
  cta_label text not null default 'Explore Menu',
  cta_href text not null default '/menu',
  image_url text not null default '',
  starts_at timestamptz,
  ends_at timestamptz,
  sort_order integer not null default 0,
  is_active boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (ends_at is null or starts_at is null or ends_at >= starts_at)
);

-- 3.9 Restaurant Settings (1:1 per restaurant)
create table if not exists public.restaurant_settings (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null unique references public.restaurants(id) on delete cascade,
  display_name text not null default 'Pista House',
  tagline text not null default 'Hyderabadi Dum Craft, Served in Kurnool',
  phone text not null default '',
  email text not null default '',
  address_line_1 text not null default '',
  address_line_2 text not null default '',
  opening_hours_json jsonb not null default '[]'::jsonb,
  delivery_enabled boolean not null default true,
  takeaway_enabled boolean not null default true,
  delivery_fee_inr integer not null default 40 check (delivery_fee_inr >= 0 and delivery_fee_inr <= 5000),
  announcement_text text not null default '',
  announcement_active boolean not null default false,
  homepage_intro_title text not null default '',
  homepage_intro_body text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3.10 Orders (ready for future real order persistence)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  order_ref text not null unique,
  customer_user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_mobile text not null,
  fulfillment public.fulfillment_type not null,
  delivery_address text not null default '',
  instructions text not null default '',
  coupon_code text not null default '',
  subtotal_inr integer not null check (subtotal_inr >= 0),
  discount_inr integer not null default 0 check (discount_inr >= 0),
  delivery_fee_inr integer not null default 0 check (delivery_fee_inr >= 0),
  total_inr integer not null check (total_inr >= 0),
  status public.order_status not null default 'pending',
  is_demo boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3.11 Order Items
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  item_name_snapshot text not null,
  unit_price_inr_snapshot integer not null check (unit_price_inr_snapshot >= 0),
  quantity integer not null check (quantity between 1 and 50),
  line_total_inr integer not null check (line_total_inr >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

-- 3.12 Table Reservations
create table if not exists public.table_reservations (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  customer_user_id uuid references auth.users(id) on delete set null,
  guest_name text not null,
  guest_phone text not null,
  reservation_date date not null,
  time_slot text not null,
  party_size smallint not null check (party_size between 1 and 30),
  seating_preference text not null default '',
  notes text not null default '',
  status public.reservation_status not null default 'pending',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- 4. Indexes for Fast Multi-Restaurant Queries
-- -----------------------------------------------------------------------------
create index if not exists idx_restaurant_staff_user on public.restaurant_staff(user_id, is_active);
create index if not exists idx_menu_categories_rest on public.menu_categories(restaurant_id, sort_order);
create index if not exists idx_menu_items_rest_pub on public.menu_items(restaurant_id, is_published, is_active, sort_order);
create index if not exists idx_menu_items_category on public.menu_items(category_id);
create index if not exists idx_promotions_rest_active on public.promotions(restaurant_id, is_active);
create index if not exists idx_coupons_rest_active on public.coupons(restaurant_id, is_active);
create index if not exists idx_banners_rest_active on public.homepage_banners(restaurant_id, is_active, sort_order);
create index if not exists idx_orders_rest_status on public.orders(restaurant_id, status, created_at desc);
create index if not exists idx_orders_customer on public.orders(customer_user_id, created_at desc);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_reservations_rest_date on public.table_reservations(restaurant_id, reservation_date);
create index if not exists idx_reservations_customer on public.table_reservations(customer_user_id, reservation_date desc);

-- -----------------------------------------------------------------------------
-- 5. Updated-At Triggers
-- -----------------------------------------------------------------------------
drop trigger if exists trg_restaurants_updated_at on public.restaurants;
create trigger trg_restaurants_updated_at before update on public.restaurants for each row execute function public.set_updated_at();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();

drop trigger if exists trg_restaurant_staff_updated_at on public.restaurant_staff;
create trigger trg_restaurant_staff_updated_at before update on public.restaurant_staff for each row execute function public.set_updated_at();

drop trigger if exists trg_menu_categories_updated_at on public.menu_categories;
create trigger trg_menu_categories_updated_at before update on public.menu_categories for each row execute function public.set_updated_at();

drop trigger if exists trg_menu_items_updated_at on public.menu_items;
create trigger trg_menu_items_updated_at before update on public.menu_items for each row execute function public.set_updated_at();

drop trigger if exists trg_promotions_updated_at on public.promotions;
create trigger trg_promotions_updated_at before update on public.promotions for each row execute function public.set_updated_at();

drop trigger if exists trg_coupons_updated_at on public.coupons;
create trigger trg_coupons_updated_at before update on public.coupons for each row execute function public.set_updated_at();

drop trigger if exists trg_homepage_banners_updated_at on public.homepage_banners;
create trigger trg_homepage_banners_updated_at before update on public.homepage_banners for each row execute function public.set_updated_at();

drop trigger if exists trg_restaurant_settings_updated_at on public.restaurant_settings;
create trigger trg_restaurant_settings_updated_at before update on public.restaurant_settings for each row execute function public.set_updated_at();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at before update on public.orders for each row execute function public.set_updated_at();

drop trigger if exists trg_reservations_updated_at on public.table_reservations;
create trigger trg_reservations_updated_at before update on public.table_reservations for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. Auth Profile Provisioning & Anti-Privilege-Escalation Triggers
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Always creates a standard customer profile. Never accepts role or
  -- is_super_admin from user-controlled signup metadata.
  insert into public.profiles (id, email, full_name, is_super_admin)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(left(trim(new.raw_user_meta_data ->> 'full_name'), 100), ''),
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.prevent_super_admin_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_super_admin is distinct from old.is_super_admin then
    -- Allow only database owner/service role (auth.uid() is null in SQL editor/service_role)
    if auth.uid() is not null then
      raise exception 'Forbidden: is_super_admin cannot be modified via client API.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_no_escalation on public.profiles;
create trigger trg_profiles_no_escalation
  before update on public.profiles
  for each row execute function public.prevent_super_admin_self_escalation();

-- -----------------------------------------------------------------------------
-- 7. Authorization Helper Functions (SECURITY DEFINER, locked search_path)
-- -----------------------------------------------------------------------------
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_super_admin = true
  );
$$;

create or replace function public.has_restaurant_role(
  target_restaurant_id uuid,
  allowed_roles public.app_role[]
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_super_admin()
    or exists (
      select 1
      from public.restaurant_staff rs
      where rs.restaurant_id = target_restaurant_id
        and rs.user_id = auth.uid()
        and rs.is_active = true
        and rs.role = any (allowed_roles)
    );
$$;

-- -----------------------------------------------------------------------------
-- 8. Row Level Security (RLS) Policies
-- -----------------------------------------------------------------------------
alter table public.restaurants enable row level security;
alter table public.profiles enable row level security;
alter table public.restaurant_staff enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.promotions enable row level security;
alter table public.coupons enable row level security;
alter table public.homepage_banners enable row level security;
alter table public.restaurant_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.table_reservations enable row level security;

-- 8.1 Restaurants
drop policy if exists "Public can read active restaurants" on public.restaurants;
create policy "Public can read active restaurants"
  on public.restaurants for select
  using (is_active = true or public.is_super_admin());

drop policy if exists "Super admin manages restaurants" on public.restaurants;
create policy "Super admin manages restaurants"
  on public.restaurants for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 8.2 Profiles
drop policy if exists "Users read own profile or super admin" on public.profiles;
create policy "Users read own profile or super admin"
  on public.profiles for select
  using (id = auth.uid() or public.is_super_admin());

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles for update
  using (id = auth.uid() or public.is_super_admin())
  with check (id = auth.uid() or public.is_super_admin());

-- 8.3 Restaurant Staff
drop policy if exists "Users read own staff row or admin reads restaurant staff" on public.restaurant_staff;
create policy "Users read own staff row or admin reads restaurant staff"
  on public.restaurant_staff for select
  using (
    user_id = auth.uid()
    or public.has_restaurant_role(restaurant_id, array['restaurant_admin']::public.app_role[])
  );

drop policy if exists "Only super admin modifies staff assignments" on public.restaurant_staff;
create policy "Only super admin modifies staff assignments"
  on public.restaurant_staff for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 8.4 Menu Categories
drop policy if exists "Public reads active categories" on public.menu_categories;
create policy "Public reads active categories"
  on public.menu_categories for select
  using (
    is_active = true
    or public.has_restaurant_role(
      restaurant_id,
      array['restaurant_admin', 'restaurant_manager', 'kitchen_staff']::public.app_role[]
    )
  );

drop policy if exists "Admins and managers write categories" on public.menu_categories;
create policy "Admins and managers write categories"
  on public.menu_categories for insert
  with check (
    public.has_restaurant_role(restaurant_id, array['restaurant_admin', 'restaurant_manager']::public.app_role[])
  );

drop policy if exists "Admins and managers update categories" on public.menu_categories;
create policy "Admins and managers update categories"
  on public.menu_categories for update
  using (
    public.has_restaurant_role(restaurant_id, array['restaurant_admin', 'restaurant_manager']::public.app_role[])
  )
  with check (
    public.has_restaurant_role(restaurant_id, array['restaurant_admin', 'restaurant_manager']::public.app_role[])
  );

drop policy if exists "Only restaurant admin deletes categories" on public.menu_categories;
create policy "Only restaurant admin deletes categories"
  on public.menu_categories for delete
  using (
    public.has_restaurant_role(restaurant_id, array['restaurant_admin']::public.app_role[])
  );

-- 8.5 Menu Items
drop policy if exists "Public reads published active menu items" on public.menu_items;
create policy "Public reads published active menu items"
  on public.menu_items for select
  using (
    (is_published = true and is_active = true)
    or public.has_restaurant_role(
      restaurant_id,
      array['restaurant_admin', 'restaurant_manager', 'kitchen_staff']::public.app_role[]
    )
  );

drop policy if exists "Admins and managers insert menu items" on public.menu_items;
create policy "Admins and managers insert menu items"
  on public.menu_items for insert
  with check (
    public.has_restaurant_role(restaurant_id, array['restaurant_admin', 'restaurant_manager']::public.app_role[])
  );

drop policy if exists "Admins and managers update menu items" on public.menu_items;
create policy "Admins and managers update menu items"
  on public.menu_items for update
  using (
    public.has_restaurant_role(restaurant_id, array['restaurant_admin', 'restaurant_manager', 'kitchen_staff']::public.app_role[])
  )
  with check (
    public.has_restaurant_role(restaurant_id, array['restaurant_admin', 'restaurant_manager', 'kitchen_staff']::public.app_role[])
  );

drop policy if exists "Only restaurant admin deletes menu items" on public.menu_items;
create policy "Only restaurant admin deletes menu items"
  on public.menu_items for delete
  using (
    public.has_restaurant_role(restaurant_id, array['restaurant_admin']::public.app_role[])
  );

-- 8.6 Promotions
drop policy if exists "Public reads active in-window promotions" on public.promotions;
create policy "Public reads active in-window promotions"
  on public.promotions for select
  using (
    (
      is_active = true
      and (starts_at is null or starts_at <= timezone('utc', now()))
      and (ends_at is null or ends_at >= timezone('utc', now()))
    )
    or public.has_restaurant_role(restaurant_id, array['restaurant_admin', 'restaurant_manager']::public.app_role[])
  );

drop policy if exists "Admins and managers manage promotions" on public.promotions;
create policy "Admins and managers manage promotions"
  on public.promotions for all
  using (
    public.has_restaurant_role(restaurant_id, array['restaurant_admin', 'restaurant_manager']::public.app_role[])
  )
  with check (
    public.has_restaurant_role(restaurant_id, array['restaurant_admin', 'restaurant_manager']::public.app_role[])
  );

-- 8.7 Coupons (staff only — validate codes server-side to avoid leaking unpublished coupons)
drop policy if exists "Admins and managers manage coupons" on public.coupons;
create policy "Admins and managers manage coupons"
  on public.coupons for all
  using (
    public.has_restaurant_role(restaurant_id, array['restaurant_admin', 'restaurant_manager']::public.app_role[])
  )
  with check (
    public.has_restaurant_role(restaurant_id, array['restaurant_admin', 'restaurant_manager']::public.app_role[])
  );

-- 8.8 Homepage Banners
drop policy if exists "Public reads active in-window banners" on public.homepage_banners;
create policy "Public reads active in-window banners"
  on public.homepage_banners for select
  using (
    (
      is_active = true
      and (starts_at is null or starts_at <= timezone('utc', now()))
      and (ends_at is null or ends_at >= timezone('utc', now()))
    )
    or public.has_restaurant_role(restaurant_id, array['restaurant_admin', 'restaurant_manager']::public.app_role[])
  );

drop policy if exists "Admins and managers manage banners" on public.homepage_banners;
create policy "Admins and managers manage banners"
  on public.homepage_banners for all
  using (
    public.has_restaurant_role(restaurant_id, array['restaurant_admin', 'restaurant_manager']::public.app_role[])
  )
  with check (
    public.has_restaurant_role(restaurant_id, array['restaurant_admin', 'restaurant_manager']::public.app_role[])
  );

-- 8.9 Restaurant Settings
drop policy if exists "Public reads restaurant settings" on public.restaurant_settings;
create policy "Public reads restaurant settings"
  on public.restaurant_settings for select
  using (true);

drop policy if exists "Restaurant admin manages settings" on public.restaurant_settings;
create policy "Restaurant admin manages settings"
  on public.restaurant_settings for all
  using (
    public.has_restaurant_role(restaurant_id, array['restaurant_admin']::public.app_role[])
  )
  with check (
    public.has_restaurant_role(restaurant_id, array['restaurant_admin']::public.app_role[])
  );

-- 8.10 Orders
drop policy if exists "Customers read own orders; staff reads restaurant orders" on public.orders;
create policy "Customers read own orders; staff reads restaurant orders"
  on public.orders for select
  using (
    customer_user_id = auth.uid()
    or public.has_restaurant_role(
      restaurant_id,
      array['restaurant_admin', 'restaurant_manager', 'kitchen_staff']::public.app_role[]
    )
  );

drop policy if exists "Staff updates restaurant orders" on public.orders;
create policy "Staff updates restaurant orders"
  on public.orders for update
  using (
    public.has_restaurant_role(
      restaurant_id,
      array['restaurant_admin', 'restaurant_manager', 'kitchen_staff']::public.app_role[]
    )
  )
  with check (
    public.has_restaurant_role(
      restaurant_id,
      array['restaurant_admin', 'restaurant_manager', 'kitchen_staff']::public.app_role[]
    )
  );

-- 8.11 Order Items
drop policy if exists "Customers read own order items; staff reads restaurant order items" on public.order_items;
create policy "Customers read own order items; staff reads restaurant order items"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (
          o.customer_user_id = auth.uid()
          or public.has_restaurant_role(
            o.restaurant_id,
            array['restaurant_admin', 'restaurant_manager', 'kitchen_staff']::public.app_role[]
          )
        )
    )
  );

-- 8.12 Table Reservations
drop policy if exists "Customers read own reservations; staff reads restaurant reservations" on public.table_reservations;
create policy "Customers read own reservations; staff reads restaurant reservations"
  on public.table_reservations for select
  using (
    customer_user_id = auth.uid()
    or public.has_restaurant_role(
      restaurant_id,
      array['restaurant_admin', 'restaurant_manager']::public.app_role[]
    )
  );

drop policy if exists "Staff updates restaurant reservations" on public.table_reservations;
create policy "Staff updates restaurant reservations"
  on public.table_reservations for update
  using (
    public.has_restaurant_role(
      restaurant_id,
      array['restaurant_admin', 'restaurant_manager']::public.app_role[]
    )
  )
  with check (
    public.has_restaurant_role(
      restaurant_id,
      array['restaurant_admin', 'restaurant_manager']::public.app_role[]
    )
  );
