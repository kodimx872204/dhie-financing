-- Team-only briefing text (options to discuss under each question for policy dialogue).
-- The public site never ships this text: it is read only by signed-in team members.
-- Content is managed in the database, not in this repository.

create table if not exists public.briefing_text (
  key        text not null,
  lang       text not null check (lang in ('en', 'fr')),
  body       text not null,
  updated_at timestamptz not null default now(),
  primary key (key, lang)
);

alter table public.briefing_text enable row level security;

drop policy if exists briefing_team_read on public.briefing_text;
create policy briefing_team_read on public.briefing_text
  for select to authenticated using (private.is_team());

drop policy if exists briefing_owner_write on public.briefing_text;
create policy briefing_owner_write on public.briefing_text
  for all to authenticated using (private.is_owner()) with check (private.is_owner());

revoke all on public.briefing_text from anon, public;
grant select, insert, update, delete on public.briefing_text to authenticated;

-- Returns {"<key>|<lang>": body} for team members, {} for anyone else (RLS filters the rows).
create or replace function public.get_briefing() returns json
language sql stable security invoker set search_path = ''
as $$
  select coalesce(json_object_agg(b.key || '|' || b.lang, b.body), '{}'::json) from public.briefing_text b
$$;

revoke execute on function public.get_briefing() from anon, public;
grant execute on function public.get_briefing() to authenticated;
