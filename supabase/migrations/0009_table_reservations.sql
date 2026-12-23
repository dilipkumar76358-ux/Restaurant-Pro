-- =============================================================================
-- RestaurantPro — Phase 9 Complete Online Table Reservation System
-- Run AFTER 0001–0008 migrations.
-- Strictly additive & non-destructive: preserves all existing tables and rows.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Extend reservation_status enum with 'rejected'
-- -----------------------------------------------------------------------------
alter type public.reservation_status add value if not exists 'rejected';

-- -----------------------------------------------------------------------------
-- 2. Configurable Reservation Settings on restaurant_settings
-- -----------------------------------------------------------------------------
alter table public.restaurant_settings
  add column if not exists reservations_enabled boolean not null default true,
  add column if not exists reservation_open_time text not null default '12:00',
  add column if not exists reservation_close_time text not null default '22:30',
  add column if not exists reservation_slot_minutes integer not null default 30 check (reservation_slot_minutes in (30, 60)),
  add column if not exists reservation_max_guests_per_slot integer not null default 24 check (reservation_max_guests_per_slot between 1 and 200),
  add column if not exists reservation_max_party_size integer not null default 12 check (reservation_max_party_size between 1 and 30),
  add column if not exists reservation_advance_days integer not null default 30 check (reservation_advance_days between 1 and 90);

-- -----------------------------------------------------------------------------
-- 3. Extend table_reservations with Reference, Email & Lifecycle Timestamps
-- -----------------------------------------------------------------------------
alter table public.table_reservations
  add column if not exists reservation_ref text,
  add column if not exists guest_email text not null default '',
  add column if not exists status_reason text not null default '',
  add column if not exists confirmed_at timestamptz,
  add column if not exists rejected_at timestamptz,
  add column if not exists cancelled_at timestamptz,
  add column if not exists completed_at timestamptz;

update public.table_reservations
set reservation_ref = 'RES-' || upper(substr(replace(id::text, '-', ''), 1, 8))
where reservation_ref is null;

create unique index if not exists idx_table_reservations_ref
  on public.table_reservations(reservation_ref)
  where reservation_ref is not null;

create index if not exists idx_reservations_slot_lookup
  on public.table_reservations(restaurant_id, reservation_date, time_slot, status);

-- Staff update policy on table_reservations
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

grant select, update on public.table_reservations to authenticated;

-- -----------------------------------------------------------------------------
-- 4. Public Slot Availability Helper (No Customer PII Exposed)
-- -----------------------------------------------------------------------------
create or replace function public.get_reservation_slot_availability(
  p_restaurant_id uuid,
  p_date date
)
returns table (
  time_slot text,
  booked_guests integer,
  max_guests integer,
  remaining_guests integer
)
language sql
stable
security definer
set search_path = public
as $$
  with cfg as (
    select coalesce(
      (select s.reservation_max_guests_per_slot
       from public.restaurant_settings s
       where s.restaurant_id = p_restaurant_id),
      24
    ) as max_cap
  ),
  agg as (
    select
      tr.time_slot,
      coalesce(sum(tr.party_size), 0)::integer as booked
    from public.table_reservations tr
    where tr.restaurant_id = p_restaurant_id
      and tr.reservation_date = p_date
      and tr.status::text in ('pending', 'confirmed', 'seated')
    group by tr.time_slot
  )
  select
    agg.time_slot,
    agg.booked as booked_guests,
    cfg.max_cap as max_guests,
    greatest(0, cfg.max_cap - agg.booked) as remaining_guests
  from agg, cfg;
$$;

grant execute on function public.get_reservation_slot_availability(uuid, date) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 5. Atomic Table Reservation Creation RPC (Advisory-Locked Against Conflicts)
--    Uses Asia/Kolkata timezone consistently for past-date/time validation.
-- -----------------------------------------------------------------------------
create or replace function public.create_table_reservation(
  p_restaurant_id uuid,
  p_guest_name text,
  p_guest_phone text,
  p_guest_email text default '',
  p_reservation_date date default null,
  p_time_slot text default '',
  p_party_size integer default 2,
  p_notes text default ''
)
returns table (
  reservation_id uuid,
  reservation_ref text,
  status text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_rest public.restaurants%rowtype;
  v_settings public.restaurant_settings%rowtype;
  v_ist_now timestamp := timezone('Asia/Kolkata', now());
  v_ist_today date := v_ist_now::date;
  v_ist_time time := v_ist_now::time;
  v_slot_time time;
  v_max_cap integer := 24;
  v_max_party integer := 12;
  v_advance_days integer := 30;
  v_booked integer := 0;
  v_duplicate_exists boolean := false;
  v_clean_phone text := trim(coalesce(p_guest_phone, ''));
  v_clean_slot text := trim(coalesce(p_time_slot, ''));
  v_res_id uuid;
  v_res_ref text;
begin
  if p_reservation_date is null or v_clean_slot = '' then
    raise exception 'Reservation date and time slot are required.';
  end if;

  -- Lock slot key for this transaction to prevent simultaneous overbooking
  perform pg_advisory_xact_lock(
    hashtext(p_restaurant_id::text || ':' || p_reservation_date::text || ':' || v_clean_slot)
  );

  select * into v_rest
  from public.restaurants r
  where r.id = p_restaurant_id
    and r.status = 'active'
    and r.is_active = true;

  if not found then
    raise exception 'This restaurant is not accepting reservations right now.';
  end if;

  select * into v_settings
  from public.restaurant_settings s
  where s.restaurant_id = p_restaurant_id;

  if found then
    if coalesce(v_settings.reservations_enabled, true) = false then
      raise exception 'Online table reservations are currently paused for this restaurant.';
    end if;
    v_max_cap := coalesce(v_settings.reservation_max_guests_per_slot, 24);
    v_max_party := coalesce(v_settings.reservation_max_party_size, 12);
    v_advance_days := coalesce(v_settings.reservation_advance_days, 30);
  end if;

  if p_party_size < 1 or p_party_size > v_max_party then
    raise exception 'Party size must be between 1 and % guests.', v_max_party;
  end if;

  if p_reservation_date < v_ist_today then
    raise exception 'Cannot book a table for a past date.';
  end if;

  if p_reservation_date > (v_ist_today + v_advance_days) then
    raise exception 'Reservations can only be booked up to % days in advance.', v_advance_days;
  end if;

  begin
    v_slot_time := v_clean_slot::time;
  exception when others then
    raise exception 'Invalid time slot format.';
  end;

  if p_reservation_date = v_ist_today and v_slot_time <= v_ist_time then
    raise exception 'Cannot book a past time slot for today.';
  end if;

  -- Prevent duplicate active reservation for the same phone, date & slot
  select exists (
    select 1
    from public.table_reservations tr
    where tr.restaurant_id = p_restaurant_id
      and tr.reservation_date = p_reservation_date
      and tr.time_slot = v_clean_slot
      and tr.guest_phone = v_clean_phone
      and tr.status::text in ('pending', 'confirmed', 'seated')
  ) into v_duplicate_exists;

  if v_duplicate_exists then
    raise exception 'An active reservation already exists for this mobile number at % on %.', v_clean_slot, p_reservation_date;
  end if;

  -- Check slot capacity
  select coalesce(sum(tr.party_size), 0)::integer
  into v_booked
  from public.table_reservations tr
  where tr.restaurant_id = p_restaurant_id
    and tr.reservation_date = p_reservation_date
    and tr.time_slot = v_clean_slot
    and tr.status::text in ('pending', 'confirmed', 'seated');

  if (v_booked + p_party_size) > v_max_cap then
    raise exception 'This time slot does not have enough capacity for % guests.', p_party_size;
  end if;

  v_res_ref := 'RES-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  insert into public.table_reservations (
    restaurant_id,
    customer_user_id,
    reservation_ref,
    guest_name,
    guest_phone,
    guest_email,
    reservation_date,
    time_slot,
    party_size,
    notes,
    status
  ) values (
    p_restaurant_id,
    v_user_id,
    v_res_ref,
    trim(p_guest_name),
    v_clean_phone,
    trim(coalesce(p_guest_email, '')),
    p_reservation_date,
    v_clean_slot,
    p_party_size,
    trim(coalesce(p_notes, '')),
    'pending'
  )
  returning id into v_res_id;

  return query select v_res_id, v_res_ref, 'pending'::text;
end;
$$;

grant execute on function public.create_table_reservation(
  uuid, text, text, text, date, text, integer, text
) to anon, authenticated;

notify pgrst, 'reload schema';
