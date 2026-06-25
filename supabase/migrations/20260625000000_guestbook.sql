create extension if not exists pgcrypto;

create table if not exists public.guestbook_entries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 30),
  message text not null check (char_length(message) between 1 and 500),
  password_hash text not null,
  approved boolean not null default false,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by uuid references auth.users(id)
);

create index if not exists guestbook_entries_approved_created_idx
  on public.guestbook_entries (approved, created_at desc);

alter table public.guestbook_entries enable row level security;

drop policy if exists "approved entries are publicly viewable" on public.guestbook_entries;
create policy "approved entries are publicly viewable"
  on public.guestbook_entries
  for select
  using (approved = true);

drop policy if exists "anyone can submit a guestbook entry" on public.guestbook_entries;
create policy "anyone can submit a guestbook entry"
  on public.guestbook_entries
  for insert
  with check (approved = false);

drop policy if exists "admins can read all entries" on public.guestbook_entries;
create policy "admins can read all entries"
  on public.guestbook_entries
  for select
  to authenticated
  using (exists (
    select 1 from public.admin_users where admin_users.user_id = auth.uid()
  ));

drop policy if exists "admins can update entries" on public.guestbook_entries;
create policy "admins can update entries"
  on public.guestbook_entries
  for update
  to authenticated
  using (exists (
    select 1 from public.admin_users where admin_users.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.admin_users where admin_users.user_id = auth.uid()
  ));

drop policy if exists "admins can delete entries" on public.guestbook_entries;
create policy "admins can delete entries"
  on public.guestbook_entries
  for delete
  to authenticated
  using (exists (
    select 1 from public.admin_users where admin_users.user_id = auth.uid()
  ));

create or replace function public.submit_guestbook_entry(
  p_name text,
  p_message text,
  p_password text
) returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
begin
  if char_length(coalesce(p_name, '')) not between 1 and 30 then
    raise exception '이름은 1~30자여야 합니다.';
  end if;
  if char_length(coalesce(p_message, '')) not between 1 and 500 then
    raise exception '메시지는 1~500자여야 합니다.';
  end if;
  if p_password !~ '^[0-9]{4}$' then
    raise exception '비밀번호는 숫자 4자리여야 합니다.';
  end if;

  insert into public.guestbook_entries (name, message, password_hash)
  values (p_name, p_message, crypt(p_password, gen_salt('bf')))
  returning id into v_id;

  return v_id;
end;
$$;

grant execute on function public.submit_guestbook_entry(text, text, text) to anon, authenticated;

create or replace function public.delete_guestbook_entry(
  p_id uuid,
  p_password text
) returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_match boolean;
begin
  select password_hash = crypt(p_password, password_hash)
    into v_match
    from public.guestbook_entries
    where id = p_id;

  if v_match is null then
    return false;
  end if;
  if not v_match then
    return false;
  end if;

  delete from public.guestbook_entries where id = p_id;
  return true;
end;
$$;

grant execute on function public.delete_guestbook_entry(uuid, text) to anon, authenticated;

create or replace function public.approve_guestbook_entry(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not exists (select 1 from public.admin_users where user_id = auth.uid()) then
    raise exception '관리자 권한이 필요합니다.';
  end if;

  update public.guestbook_entries
     set approved = true,
         approved_at = now(),
         approved_by = auth.uid()
   where id = p_id;
end;
$$;

grant execute on function public.approve_guestbook_entry(uuid) to authenticated;
