-- Coverage and outcome indicators from the WHO Global Health Observatory (long format).
-- Public read; owners replace one indicator at a time through replace_outcome().
create table if not exists public.outcome_values (
  indicator text not null check (indicator ~ '^[a-z0-9_]{2,30}$'),
  code      text not null check (code ~ '^[A-Z]{3}$'),
  year      int  not null check (year between 1950 and 2100),
  value     double precision not null,
  low       double precision,
  high      double precision,
  primary key (indicator, code, year)
);

create table if not exists public.outcome_sources (
  indicator        text primary key,
  source_file      text,
  row_count        int not null,
  country_count    int not null,
  first_year       int,
  last_year        int,
  updated_by_email text,
  updated_at       timestamptz not null default now()
);

alter table public.outcome_values  enable row level security;
alter table public.outcome_sources enable row level security;
create policy outcomes_read on public.outcome_values  for select to anon, authenticated using (true);
create policy sources_read  on public.outcome_sources for select to anon, authenticated using (true);
revoke all on public.outcome_values, public.outcome_sources from anon, authenticated;
grant select on public.outcome_values, public.outcome_sources to anon, authenticated;

create or replace function public.get_outcomes() returns json
language sql stable set search_path = '' as $$
  select json_build_object(
    'sources', coalesce((select json_agg(s order by s.indicator) from public.outcome_sources s), '[]'::json),
    'rows', coalesce((select json_agg(json_build_array(v.indicator, v.code, v.year, v.value, v.low, v.high)
                       order by v.indicator, v.code, v.year) from public.outcome_values v), '[]'::json))
$$;

-- p_rows: [{"code":"COD","year":2023,"value":41,"low":null,"high":null}, ...]
create or replace function public.replace_outcome(p_indicator text, p_rows jsonb, p_source text) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not private.is_owner() then raise exception 'Only an owner can update outcome indicators.' using errcode = '42501'; end if;
  if p_indicator !~ '^[a-z0-9_]{2,30}$' then raise exception 'Invalid indicator key.'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then raise exception 'No rows to save.'; end if;
  if jsonb_array_length(p_rows) > 20000 then raise exception 'Too many rows.'; end if;
  delete from public.outcome_values where indicator = p_indicator;
  insert into public.outcome_values (indicator, code, year, value, low, high)
  select p_indicator, r.code, r.year, r.value, r.low, r.high
  from jsonb_to_recordset(p_rows) as r(code text, year int, value double precision, low double precision, high double precision)
  where r.value is not null;
  get diagnostics n = row_count;
  insert into public.outcome_sources (indicator, source_file, row_count, country_count, first_year, last_year, updated_by_email, updated_at)
  select p_indicator, left(p_source, 200), n, count(distinct code), min(year), max(year), lower(auth.jwt() ->> 'email'), now()
  from public.outcome_values where indicator = p_indicator
  on conflict (indicator) do update set source_file = excluded.source_file, row_count = excluded.row_count,
    country_count = excluded.country_count, first_year = excluded.first_year, last_year = excluded.last_year,
    updated_by_email = excluded.updated_by_email, updated_at = excluded.updated_at;
  insert into public.audit_log (actor_email, action, detail)
  values (lower(auth.jwt() ->> 'email'), 'outcome_update', jsonb_build_object('label', p_indicator, 'rows', n, 'file', left(p_source, 200)));
  return n;
end $$;

revoke execute on function public.replace_outcome(text, jsonb, text) from public, anon;
grant execute on function public.replace_outcome(text, jsonb, text) to authenticated;
grant execute on function public.get_outcomes() to anon, authenticated;
