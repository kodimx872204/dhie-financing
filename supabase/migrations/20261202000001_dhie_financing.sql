-- DHIE health financing: versioned datasets with draft -> published workflow.
-- Public visitors read only the published dataset. Team members (owner, editors) upload drafts;
-- only owners publish, roll back and manage the team. All admin writes go through RPCs.

-- ---------- Tables ----------
create table if not exists public.team_members (
  email      text primary key check (email = lower(email) and position('@' in email) > 1),
  role       text not null check (role in ('owner', 'editor')),
  added_by   text,
  added_at   timestamptz not null default now()
);

create table if not exists public.datasets (
  id                 uuid primary key default gen_random_uuid(),
  label              text not null check (length(label) between 1 and 200),
  status             text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  release            text,
  source_file        text,
  source_sha256      text,
  constant_year      int  not null,
  first_year         int  not null,
  last_year          int  not null check (last_year >= first_year),
  preliminary_year   int,
  row_count          int  not null,
  country_count      int  not null,
  validation         jsonb,
  notes              text check (notes is null or length(notes) <= 2000),
  created_by         uuid not null default auth.uid(),
  created_by_email   text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  created_at         timestamptz not null default now(),
  published_by_email text,
  published_at       timestamptz
);
create unique index if not exists datasets_one_published on public.datasets (status) where status = 'published';

create table if not exists public.panel_rows (
  dataset_id     uuid not null references public.datasets (id) on delete cascade,
  code           text not null check (code ~ '^[A-Z]{3}$'),
  location       text not null,
  year           int  not null,
  pop            double precision,
  che_gdp        double precision,
  che_pc_const   double precision,
  gghed_pc_const double precision,
  gghed_gge      double precision,
  gghed_che      double precision,
  oops_che       double precision,
  ext_che        double precision,
  gdp_pc_const   double precision,
  pvtd_che       double precision,
  documented     smallint not null default 0,
  sadc           smallint not null default 0,
  eac            smallint not null default 0,
  eccas          smallint not null default 0,
  lic            smallint not null default 0,
  fcs            smallint not null default 0,
  primary key (dataset_id, code, year)
);

create table if not exists public.audit_log (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  actor_email text,
  action      text not null,
  dataset_id  uuid,
  detail      jsonb
);

-- ---------- Helpers ----------
create or replace function public.team_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.team_members where email = lower(coalesce(auth.jwt() ->> 'email', ''))
$$;
create or replace function public.is_team() returns boolean
language sql stable security definer set search_path = '' as $$ select public.team_role() is not null $$;
create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$ select public.team_role() = 'owner' $$;

-- ---------- Row-level security ----------
alter table public.team_members enable row level security;
alter table public.datasets     enable row level security;
alter table public.panel_rows   enable row level security;
alter table public.audit_log    enable row level security;

create policy team_read on public.team_members for select to authenticated using (public.is_team());

create policy datasets_read on public.datasets for select to anon, authenticated
  using (status = 'published' or public.is_team());
create policy datasets_insert on public.datasets for insert to authenticated
  with check (public.is_team() and status = 'draft' and created_by = auth.uid());

create policy rows_read on public.panel_rows for select to anon, authenticated
  using (exists (select 1 from public.datasets d where d.id = dataset_id and (d.status = 'published' or public.is_team())));
create policy rows_insert on public.panel_rows for insert to authenticated
  with check (public.is_team() and exists (
    select 1 from public.datasets d where d.id = dataset_id and d.status = 'draft' and d.created_by = auth.uid()));

create policy audit_read on public.audit_log for select to authenticated using (public.is_team());

revoke all on public.team_members, public.datasets, public.panel_rows, public.audit_log from anon, authenticated;
grant select on public.datasets, public.panel_rows to anon, authenticated;
grant insert on public.datasets, public.panel_rows to authenticated;
grant select on public.team_members, public.audit_log to authenticated;

-- ---------- Audit trigger on upload ----------
create or replace function public.log_upload() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_log (actor_email, action, dataset_id, detail)
  values (new.created_by_email, 'upload', new.id,
          jsonb_build_object('label', new.label, 'rows', new.row_count, 'validation', new.validation ->> 'status'));
  return new;
end $$;
create trigger datasets_log_upload after insert on public.datasets for each row execute function public.log_upload();

-- ---------- Read RPCs ----------
create or replace function public.dataset_json(p_id uuid) returns json
language sql stable set search_path = '' as $$
  select json_build_object(
    'meta', (select json_build_object('id', d.id, 'label', d.label, 'status', d.status, 'release', d.release,
               'constant_year', d.constant_year, 'first_year', d.first_year, 'last_year', d.last_year,
               'preliminary_year', d.preliminary_year, 'row_count', d.row_count, 'country_count', d.country_count,
               'published_at', d.published_at, 'created_at', d.created_at)
             from public.datasets d where d.id = p_id),
    'rows', coalesce((select json_agg(r order by r.code, r.year) from (
               select code, location, year, pop, che_gdp, che_pc_const, gghed_pc_const, gghed_gge, gghed_che, oops_che,
                      ext_che, gdp_pc_const, pvtd_che, documented, sadc, eac, eccas, lic, fcs
               from public.panel_rows where dataset_id = p_id) r), '[]'::json))
  where exists (select 1 from public.datasets d where d.id = p_id)
$$;

-- Public: the currently published dataset (runs with the caller's rights, so RLS applies).
create or replace function public.get_published_dataset() returns json
language sql stable set search_path = '' as $$
  select public.dataset_json(id) from public.datasets where status = 'published' limit 1
$$;

-- Team: any dataset (drafts visible to team members only, through RLS).
create or replace function public.get_dataset(p_id uuid) returns json
language sql stable set search_path = '' as $$ select public.dataset_json(p_id) $$;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = '' as $$ select public.team_role() $$;

-- ---------- Admin RPCs ----------
create or replace function public.publish_dataset(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_status text; v_val text; v_rows int; v_actual int;
begin
  if not public.is_owner() then raise exception 'Only an owner can publish.' using errcode = '42501'; end if;
  select status, validation ->> 'status', row_count into v_status, v_val, v_rows from public.datasets where id = p_id for update;
  if v_status is null then raise exception 'Dataset not found.'; end if;
  if v_status = 'published' then return; end if;
  if v_val = 'fail' then raise exception 'This dataset failed validation and cannot be published.'; end if;
  select count(*) into v_actual from public.panel_rows where dataset_id = p_id;
  if v_actual = 0 or v_actual <> v_rows then
    raise exception 'Upload incomplete: % of % rows stored. Delete this draft and upload again.', v_actual, v_rows;
  end if;
  update public.datasets set status = 'archived' where status = 'published';
  update public.datasets set status = 'published', published_at = now(),
         published_by_email = lower(auth.jwt() ->> 'email') where id = p_id;
  insert into public.audit_log (actor_email, action, dataset_id, detail)
  values (lower(auth.jwt() ->> 'email'), case when v_status = 'archived' then 'rollback' else 'publish' end, p_id, null);
end $$;

create or replace function public.delete_dataset(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_status text; v_by uuid;
begin
  select status, created_by into v_status, v_by from public.datasets where id = p_id;
  if v_status is null then raise exception 'Dataset not found.'; end if;
  if v_status = 'published' then raise exception 'The published dataset cannot be deleted. Publish another one first.'; end if;
  if not (public.is_owner() or (public.is_team() and v_status = 'draft' and v_by = auth.uid())) then
    raise exception 'You can only delete your own drafts.' using errcode = '42501';
  end if;
  delete from public.datasets where id = p_id;
  insert into public.audit_log (actor_email, action, dataset_id) values (lower(auth.jwt() ->> 'email'), 'delete', p_id);
end $$;

create or replace function public.add_team_member(p_email text, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'Only an owner can manage the team.' using errcode = '42501'; end if;
  if p_role not in ('owner', 'editor') then raise exception 'Role must be owner or editor.'; end if;
  insert into public.team_members (email, role, added_by) values (lower(trim(p_email)), p_role, lower(auth.jwt() ->> 'email'))
  on conflict (email) do update set role = excluded.role;
  insert into public.audit_log (actor_email, action, detail)
  values (lower(auth.jwt() ->> 'email'), 'team_add', jsonb_build_object('email', lower(trim(p_email)), 'role', p_role));
end $$;

create or replace function public.remove_team_member(p_email text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'Only an owner can manage the team.' using errcode = '42501'; end if;
  if (select role from public.team_members where email = lower(p_email)) = 'owner'
     and (select count(*) from public.team_members where role = 'owner') <= 1 then
    raise exception 'You cannot remove the last owner.';
  end if;
  delete from public.team_members where email = lower(p_email);
  insert into public.audit_log (actor_email, action, detail)
  values (lower(auth.jwt() ->> 'email'), 'team_remove', jsonb_build_object('email', lower(p_email)));
end $$;

revoke execute on function public.publish_dataset(uuid), public.delete_dataset(uuid),
  public.add_team_member(text, text), public.remove_team_member(text), public.my_role(),
  public.log_upload() from public, anon;
grant execute on function public.publish_dataset(uuid), public.delete_dataset(uuid),
  public.add_team_member(text, text), public.remove_team_member(text), public.my_role() to authenticated;
-- Used inside RLS policies, so every role must be able to call them (they return null/false for visitors).
grant execute on function public.team_role(), public.is_team(), public.is_owner() to anon, authenticated;
grant execute on function public.get_published_dataset(), public.get_dataset(uuid), public.dataset_json(uuid) to anon, authenticated;
