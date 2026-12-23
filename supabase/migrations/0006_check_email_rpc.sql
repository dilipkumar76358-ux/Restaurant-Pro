-- =============================================================================
-- RestaurantPro — Safe Email Existence Check RPC for Forgot Password
-- Returns boolean only (no PII, IDs, or profile columns exposed).
-- =============================================================================

create or replace function public.account_exists_by_email(target_email text)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from auth.users u
    where lower(u.email) = lower(trim(target_email))
  );
$$;

grant execute on function public.account_exists_by_email(text) to anon, authenticated;

notify pgrst, 'reload schema';
