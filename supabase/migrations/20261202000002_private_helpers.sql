-- Keep internal helpers out of the public API (PostgREST only exposes the public schema).
-- Applied after 20261202000001. Admin RPCs are re-created to call private.* helpers.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

alter function public.team_role() set schema private;
alter function public.is_team() set schema private;
alter function public.is_owner() set schema private;
alter function public.log_upload() set schema private;

create or replace function private.is_team() returns boolean
language sql stable security definer set search_path = '' as $$ select private.team_role() is not null $$;
create or replace function private.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$ select private.team_role() = 'owner' $$;

revoke execute on function private.team_role(), private.is_team(), private.is_owner(), private.log_upload() from public;
grant execute on function private.team_role(), private.is_team(), private.is_owner() to anon, authenticated;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = '' as $$ select private.team_role() $$;
-- publish_dataset, delete_dataset, add_team_member, remove_team_member: same bodies as in
-- migration 0001 with public.is_owner()/public.is_team() replaced by private.is_owner()/private.is_team().

create or replace function public.publish_dataset(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_status text; v_val text; v_rows int; v_actual int;
begin
  if not private.is_owner() then raise exception 'Only an owner can publish.' using errcode = '42501'; end if;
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
  if not (private.is_owner() or (private.is_team() and v_status = 'draft' and v_by = auth.uid())) then
    raise exception 'You can only delete your own drafts.' using errcode = '42501';
  end if;
  delete from public.datasets where id = p_id;
  insert into public.audit_log (actor_email, action, dataset_id) values (lower(auth.jwt() ->> 'email'), 'delete', p_id);
end $$;

create or replace function public.add_team_member(p_email text, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_owner() then raise exception 'Only an owner can manage the team.' using errcode = '42501'; end if;
  if p_role not in ('owner', 'editor') then raise exception 'Role must be owner or editor.'; end if;
  insert into public.team_members (email, role, added_by) values (lower(trim(p_email)), p_role, lower(auth.jwt() ->> 'email'))
  on conflict (email) do update set role = excluded.role;
  insert into public.audit_log (actor_email, action, detail)
  values (lower(auth.jwt() ->> 'email'), 'team_add', jsonb_build_object('email', lower(trim(p_email)), 'role', p_role));
end $$;

create or replace function public.remove_team_member(p_email text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_owner() then raise exception 'Only an owner can manage the team.' using errcode = '42501'; end if;
  if (select role from public.team_members where email = lower(p_email)) = 'owner'
     and (select count(*) from public.team_members where role = 'owner') <= 1 then
    raise exception 'You cannot remove the last owner.';
  end if;
  delete from public.team_members where email = lower(p_email);
  insert into public.audit_log (actor_email, action, detail)
  values (lower(auth.jwt() ->> 'email'), 'team_remove', jsonb_build_object('email', lower(p_email)));
end $$;
