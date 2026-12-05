-- Ejecutar en Supabase SQL Editor para habilitar persistencia en producción y percentiles globales

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  handle text not null,
  machine_label text not null default 'Mi PC',
  anonymous_mode boolean not null default false,
  include_in_leaderboard boolean not null default true,
  verified_mcp boolean not null default false,
  is_demo boolean not null default false,
  year integer not null default 2026,
  archetype text not null,
  source_hash text not null,
  prompts integer not null,
  steps integer not null,
  tool_calls integer not null,
  active_hours numeric(8,1) not null,
  active_days integer not null,
  max_streak integer not null,
  ai_human_ratio integer not null,
  autonomy_ratio numeric(6,1) not null,
  peak_hour integer not null,
  night_pct integer not null,
  top_model text not null,
  top_topic text not null,
  chaos_events integer not null default 0,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_submissions_leaderboard on public.submissions (include_in_leaderboard, steps desc);
create index if not exists idx_submissions_source_hash on public.submissions (source_hash);

create or replace function public.get_submission_percentiles(target_slug text)
returns table (
  autonomy_top_pct integer,
  prompts_top_pct integer,
  night_top_pct integer,
  ratio_top_pct integer,
  chaos_top_pct integer,
  sample_size bigint
)
language sql
stable
as $$
  with ranked as (
    select
      slug,
      greatest(1, round((1 - percent_rank() over (order by autonomy_ratio)) * 100)::int) as autonomy_top_pct,
      greatest(1, round((1 - percent_rank() over (order by prompts)) * 100)::int) as prompts_top_pct,
      greatest(1, round((1 - percent_rank() over (order by night_pct)) * 100)::int) as night_top_pct,
      greatest(1, round((1 - percent_rank() over (order by ai_human_ratio)) * 100)::int) as ratio_top_pct,
      greatest(1, round((1 - percent_rank() over (order by chaos_events)) * 100)::int) as chaos_top_pct,
      count(*) over () as sample_size
    from public.submissions
    where include_in_leaderboard = true
  )
  select autonomy_top_pct, prompts_top_pct, night_top_pct, ratio_top_pct, chaos_top_pct, sample_size
  from ranked
  where slug = target_slug;
$$;
