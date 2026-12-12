-- Caps for paid AI itinerary drafts: a per-user daily limit plus global daily and monthly
-- limits. The server reserves one request before calling the provider, so a failed or slow
-- provider call still counts toward the budget.
create table public.ai_itinerary_usage_daily (
  -- Usage rows are personal data and leave with the account.
  user_id uuid not null references auth.users (id) on delete cascade,
  usage_date date not null,
  request_count integer not null default 0 check (request_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_date)
);

-- Global totals are summed by date across every user.
create index ai_itinerary_usage_daily_usage_date_idx
on public.ai_itinerary_usage_daily (usage_date);

alter table public.ai_itinerary_usage_daily enable row level security;

revoke all on table public.ai_itinerary_usage_daily from public, anon, authenticated;
grant select, insert, update on table public.ai_itinerary_usage_daily to service_role;

create function public.reserve_ai_itinerary_usage(
  p_user_id uuid,
  p_user_daily_limit integer,
  p_daily_limit integer,
  p_monthly_limit integer
)
returns table (
  allowed boolean,
  limit_reason text,
  user_daily_used integer,
  daily_used integer,
  monthly_used integer
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_usage_date date := (now() at time zone 'Asia/Seoul')::date;
  current_month_start date := date_trunc('month', (now() at time zone 'Asia/Seoul'))::date;
  current_user_daily_count integer;
  current_daily_count integer;
  current_monthly_count integer;
begin
  if p_user_id is null then
    raise exception 'AI itinerary usage requires a user';
  end if;

  if p_user_daily_limit < 1 or p_daily_limit < 1 or p_monthly_limit < 1 then
    raise exception 'AI itinerary usage limits must be positive';
  end if;

  -- A single lock serializes every reservation, so concurrent requests from different users
  -- cannot overshoot the global totals.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('ai-itinerary-usage', 0)
  );

  select coalesce((
    select usage.request_count
    from public.ai_itinerary_usage_daily as usage
    where usage.user_id = p_user_id
      and usage.usage_date = current_usage_date
  ), 0)
  into current_user_daily_count;

  select coalesce(sum(usage.request_count), 0)::integer
  into current_daily_count
  from public.ai_itinerary_usage_daily as usage
  where usage.usage_date = current_usage_date;

  select coalesce(sum(usage.request_count), 0)::integer
  into current_monthly_count
  from public.ai_itinerary_usage_daily as usage
  where usage.usage_date >= current_month_start
    and usage.usage_date < (current_month_start + interval '1 month')::date;

  -- The traveler's own limit is reported first because it is the one they can act on.
  if current_user_daily_count >= p_user_daily_limit then
    return query select
      false, 'user_daily'::text, current_user_daily_count, current_daily_count, current_monthly_count;
    return;
  end if;

  if current_daily_count >= p_daily_limit then
    return query select
      false, 'global_daily'::text, current_user_daily_count, current_daily_count, current_monthly_count;
    return;
  end if;

  if current_monthly_count >= p_monthly_limit then
    return query select
      false, 'global_monthly'::text, current_user_daily_count, current_daily_count, current_monthly_count;
    return;
  end if;

  insert into public.ai_itinerary_usage_daily (user_id, usage_date, request_count)
  values (p_user_id, current_usage_date, 1)
  on conflict (user_id, usage_date) do update
  set
    request_count = public.ai_itinerary_usage_daily.request_count + 1,
    updated_at = now()
  returning request_count into current_user_daily_count;

  return query select
    true, null::text, current_user_daily_count, current_daily_count + 1, current_monthly_count + 1;
end;
$$;

revoke all on function public.reserve_ai_itinerary_usage(uuid, integer, integer, integer)
from public, anon, authenticated;
grant execute on function public.reserve_ai_itinerary_usage(uuid, integer, integer, integer)
to service_role;
