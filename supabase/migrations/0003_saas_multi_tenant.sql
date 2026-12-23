-- =============================================================================
-- RestaurantPro — Phase 5 Multi-Restaurant SaaS Architecture Migration
-- Run AFTER 0001_schema_and_rls.sql and 0002_storage.sql.
-- Strictly additive & idempotent — preserves all existing Pista House data.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Restaurant Lifecycle Status Enum & Extended Columns
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'restaurant_status') then
    create type public.restaurant_status as enum ('active', 'onboarding', 'suspended');
  end if;
end $$;

alter table public.restaurants
  add column if not exists status public.restaurant_status not null default 'active',
  add column if not exists subdomain text unique,
  add column if not exists primary_domain text unique,
  add column if not exists contact_email text not null default '',
  add column if not exists contact_phone text not null default '',
  add column if not exists plan_tier text not null default 'standard',
  add column if not exists suspended_reason text not null default '',
  add column if not exists brand_theme jsonb not null default '{"primary":"#561624","cream":"#F7F1E5","accent":"#C9A45C"}'::jsonb;

-- Keep Pista House record cleanly tagged with future subdomain placeholder (domain not required yet)
update public.restaurants
set
  subdomain = coalesce(subdomain, 'pista-house'),
  status = case when is_active then 'active'::public.restaurant_status else 'suspended'::public.restaurant_status end
where slug = 'pista-house-kurnool';

-- -----------------------------------------------------------------------------
-- 2. Restaurant Domains Table (multiple domains / subdomains per tenant)
-- -----------------------------------------------------------------------------
create table if not exists public.restaurant_domains (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  hostname text not null unique check (hostname = lower(hostname) and char_length(trim(hostname)) >= 3),
  is_primary boolean not null default false,
  is_verified boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_restaurant_domains_rest on public.restaurant_domains(restaurant_id);
create index if not exists idx_restaurant_domains_host on public.restaurant_domains(hostname);

drop trigger if exists trg_restaurant_domains_updated_at on public.restaurant_domains;
create trigger trg_restaurant_domains_updated_at
  before update on public.restaurant_domains
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. Platform-Wide Settings Table (singleton key = 'default')
-- -----------------------------------------------------------------------------
create table if not exists public.platform_settings (
  key text primary key default 'default' check (key = 'default'),
  platform_name text not null default 'RestaurantPro',
  base_domain text not null default 'restaurantpro.in',
  support_email text not null default '',
  default_plan_tier text not null default 'standard',
  allow_new_restaurant_onboarding boolean not null default true,
  maintenance_mode boolean not null default false,
  announcement_text text not null default '',
  updated_at timestamptz not null default timezone('utc', now())
);

insert into public.platform_settings (key)
values ('default')
on conflict (key) do nothing;

drop trigger if exists trg_platform_settings_updated_at on public.platform_settings;
create trigger trg_platform_settings_updated_at
  before update on public.platform_settings
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Administrative Audit Logs (append-only)
-- -----------------------------------------------------------------------------
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_email text not null default '',
  actor_role text not null default '',
  restaurant_id uuid references public.restaurants(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text not null default '',
  summary text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_audit_logs_created on public.admin_audit_logs(created_at desc);
create index if not exists idx_audit_logs_restaurant on public.admin_audit_logs(restaurant_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 5. Cross-Tenant Integrity Triggers (defense in depth alongside RLS)
-- -----------------------------------------------------------------------------

-- Ensure a menu_item can never link to a menu_category belonging to another restaurant
create or replace function public.enforce_menu_item_same_tenant()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cat_restaurant uuid;
begin
  select restaurant_id into v_cat_restaurant
  from public.menu_categories
  where id = new.category_id;

  if v_cat_restaurant is null or v_cat_restaurant <> new.restaurant_id then
    raise exception 'Cross-tenant violation: menu item category belongs to a different restaurant.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_menu_items_same_tenant on public.menu_items;
create trigger trg_menu_items_same_tenant
  before insert or update of restaurant_id, category_id on public.menu_items
  for each row execute function public.enforce_menu_item_same_tenant();

-- Ensure an order_item always belongs to the same restaurant as its parent order
create or replace function public.enforce_order_item_same_tenant()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_restaurant uuid;
begin
  select restaurant_id into v_order_restaurant
  from public.orders
  where id = new.order_id;

  if v_order_restaurant is null or v_order_restaurant <> new.restaurant_id then
    raise exception 'Cross-tenant violation: order item restaurant does not match parent order.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_order_items_same_tenant on public.order_items;
create trigger trg_order_items_same_tenant
  before insert or update of restaurant_id, order_id on public.order_items
  for each row execute function public.enforce_order_item_same_tenant();

-- Restrict kitchen_staff at the DB layer to updating ONLY availability on menu_items
create or replace function public.enforce_kitchen_staff_menu_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow SQL editor/service role and full editors (super admin, restaurant admin, manager)
  if auth.uid() is null
     or public.has_restaurant_role(new.restaurant_id, array['restaurant_admin', 'restaurant_manager']::public.app_role[])
  then
    return new;
  end if;

  -- Otherwise caller is kitchen_staff: block every column except availability
  if new.name is distinct from old.name
     or new.slug is distinct from old.slug
     or new.restaurant_id is distinct from old.restaurant_id
     or new.category_id is distinct from old.category_id
     or new.description is distinct from old.description
     or new.long_description is distinct from old.long_description
     or new.price_inr is distinct from old.price_inr
     or new.dietary is distinct from old.dietary
     or new.spice_level is distinct from old.spice_level
     or new.portion_size is distinct from old.portion_size
     or new.highlights is distinct from old.highlights
     or new.serving_note is distinct from old.serving_note
     or new.image_url is distinct from old.image_url
     or new.is_popular is distinct from old.is_popular
     or new.is_signature is distinct from old.is_signature
     or new.is_published is distinct from old.is_published
     or new.is_active is distinct from old.is_active
     or new.sort_order is distinct from old.sort_order
  then
    raise exception 'Forbidden: kitchen_staff may only update menu item availability.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_menu_items_kitchen_guard on public.menu_items;
create trigger trg_menu_items_kitchen_guard
  before update on public.menu_items
  for each row execute function public.enforce_kitchen_staff_menu_update();

-- Keep restaurants.is_active synchronized with restaurants.status
create or replace function public.sync_restaurant_active_flag()
returns trigger
language plpgsql
as $$
begin
  new.is_active = (new.status = 'active');
  return new;
end;
$$;

drop trigger if exists trg_restaurants_sync_active on public.restaurants;
create trigger trg_restaurants_sync_active
  before insert or update of status on public.restaurants
  for each row execute function public.sync_restaurant_active_flag();

-- -----------------------------------------------------------------------------
-- 6. Tightened RLS Policies for Phase 5 SaaS Isolation
-- -----------------------------------------------------------------------------

alter table public.restaurant_domains enable row level security;
alter table public.platform_settings enable row level security;
alter table public.admin_audit_logs enable row level security;

-- Update restaurants SELECT policy so suspended/onboarding restaurants are hidden publicly
-- while assigned staff and Platform Super Admin can still view them.
drop policy if exists "Public can read active restaurants" on public.restaurants;
drop policy if exists "Public reads active restaurants; staff reads own; super admin r" on public.restaurants;
drop policy if exists "Public reads active restaurants" on public.restaurants;
create policy "Public reads active restaurants"
  on public.restaurants for select
  using (
    (status = 'active' and is_active = true)
    or public.is_super_admin()
    or public.has_restaurant_role(
      id,
      array['restaurant_admin', 'restaurant_manager', 'kitchen_staff']::public.app_role[]
    )
  );

-- Restaurant Domains: public can resolve verified domains of active restaurants; super admin manages all
drop policy if exists "Public reads verified active domains" on public.restaurant_domains;
create policy "Public reads verified active domains"
  on public.restaurant_domains for select
  using (
    is_verified = true
    or public.is_super_admin()
    or public.has_restaurant_role(restaurant_id, array['restaurant_admin']::public.app_role[])
  );

drop policy if exists "Super admin manages restaurant domains" on public.restaurant_domains;
create policy "Super admin manages restaurant domains"
  on public.restaurant_domains for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- Platform Settings: strictly Platform Super Admin only
drop policy if exists "Super admin manages platform settings" on public.platform_settings;
create policy "Super admin manages platform settings"
  on public.platform_settings for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- Admin Audit Logs: append-only (no UPDATE/DELETE policies)
drop policy if exists "Super admin reads all logs; restaurant admin reads own" on public.admin_audit_logs;
create policy "Super admin reads all logs; restaurant admin reads own"
  on public.admin_audit_logs for select
  using (
    public.is_super_admin()
    or (
      restaurant_id is not null
      and public.has_restaurant_role(restaurant_id, array['restaurant_admin']::public.app_role[])
    )
  );

drop policy if exists "Staff and super admin append audit logs" on public.admin_audit_logs;
create policy "Staff and super admin append audit logs"
  on public.admin_audit_logs for insert
  with check (
    public.is_super_admin()
    or (
      restaurant_id is not null
      and public.has_restaurant_role(
        restaurant_id,
        array['restaurant_admin', 'restaurant_manager']::public.app_role[]
      )
    )
  );
