-- PHANTOM 1.0 foundation. Run once in a fresh Supabase project.
-- Hybrid resource schema: ownership is relational, module payloads are JSONB.
-- This is deliberately NOT advertised as the full normalized target schema.
begin;
create extension if not exists pgcrypto;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '' check (length(display_name)<=100),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.resources (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 kind text not null check (kind in ('courses','notes','documents','flashcards','tasks','goals','habits','habit_entries','focus_sessions','conversations','messages','assessment_attempts','learning_memory','ai_usage_records','reflections','preferences','lesson_progress')),
 title text not null check(length(trim(title)) between 1 and 200),
 data jsonb not null default '{}' check(jsonb_typeof(data)='object' and octet_length(data::text)<=450000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index resources_user_kind_updated on public.resources(user_id,kind,updated_at desc);
create index resources_data_gin on public.resources using gin(data jsonb_path_ops);
create index resources_fulltext on public.resources using gin(to_tsvector('english',title || ' ' || coalesce(data->>'content','')));
-- Idempotency constraints prevent concurrent duplicate progress / habit records.
create unique index unique_lesson_progress on public.resources(user_id,(data->>'courseId'),(data->>'lessonId')) where kind='lesson_progress';
create unique index unique_habit_date on public.resources(user_id,(data->>'habitId'),(data->>'date')) where kind='habit_entries';
create unique index one_active_focus on public.resources(user_id) where kind='focus_sessions' and data->>'status' in ('running','paused');
create unique index one_preferences on public.resources(user_id) where kind='preferences';
alter table public.profiles enable row level security;
alter table public.resources enable row level security;
create policy profiles_read on public.profiles for select to authenticated using(id=auth.uid());
create policy profiles_update on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy resources_read on public.resources for select to authenticated using(user_id=auth.uid());
create policy resources_delete on public.resources for delete to authenticated using(user_id=auth.uid());
-- Server-verified evidence is writable only through server workflows (service role).
-- Service-role credentials NEVER go to the browser. Every workflow derives ownership from getUser().
create policy resources_create on public.resources for insert to authenticated with check(user_id=auth.uid() and kind not in ('assessment_attempts','lesson_progress','focus_sessions','habit_entries','messages','ai_usage_records'));
create policy resources_update on public.resources for update to authenticated using(user_id=auth.uid() and kind not in ('assessment_attempts','lesson_progress','focus_sessions','habit_entries','messages','ai_usage_records')) with check(user_id=auth.uid() and kind not in ('assessment_attempts','lesson_progress','focus_sessions','habit_entries','messages','ai_usage_records'));
create function public.create_phantom_profile() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into public.profiles(id) values(new.id) on conflict do nothing; return new; end; $$;
create trigger phantom_new_user after insert on auth.users for each row execute function public.create_phantom_profile();
-- Backfill users who signed up before this migration.
insert into public.profiles(id) select id from auth.users on conflict do nothing;
create table public.rate_limits (
 user_id uuid not null references public.profiles(id) on delete cascade,
 bucket text not null check(length(bucket)<=100),
 requests integer not null, expires_at timestamptz not null,
 primary key(user_id,bucket)
);
alter table public.rate_limits enable row level security;
-- No direct client policies: accessible only via the bounded function.
create function public.check_rate_limit(bucket_name text, max_requests integer, window_seconds integer) returns boolean
language plpgsql security definer set search_path=public as $$
declare n integer;
begin
 if auth.uid() is null then return false; end if;
 if length(bucket_name)>100 then return false; end if;
 insert into public.rate_limits(user_id,bucket,requests,expires_at)
 values(auth.uid(),bucket_name,1,now()+make_interval(secs=>greatest(1,least(window_seconds,3600))))
 on conflict(user_id,bucket) do update set
 requests=case when rate_limits.expires_at<=now() then 1 else rate_limits.requests+1 end,
 expires_at=case when rate_limits.expires_at<=now() then excluded.expires_at else rate_limits.expires_at end
 returning requests into n;
 return n<=greatest(1,least(max_requests,120));
end; $$;
revoke all on function public.check_rate_limit(text,integer,integer) from public,anon;
grant execute on function public.check_rate_limit(text,integer,integer) to authenticated;
revoke all on function public.create_phantom_profile() from public,anon,authenticated;
commit;
