create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'grade',
  title text not null,
  subtitle text,
  author_name text not null,
  grade_label text,
  description text,
  creator_url text not null,
  embed_code text,
  cover_url text,
  featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.books add column if not exists category text not null default 'grade';

insert into storage.buckets (id, name, public)
values ('thumbnails', 'thumbnails', true)
on conflict (id) do nothing;

alter table public.books enable row level security;
alter table public.admin_users enable row level security;

drop policy if exists "books are publicly viewable" on public.books;
create policy "books are publicly viewable"
  on public.books
  for select
  using (true);

drop policy if exists "admins can insert books" on public.books;
create policy "admins can insert books"
  on public.books
  for insert
  to authenticated
  with check (exists (
    select 1 from public.admin_users where admin_users.user_id = auth.uid()
  ));

drop policy if exists "admins can update books" on public.books;
create policy "admins can update books"
  on public.books
  for update
  to authenticated
  using (exists (
    select 1 from public.admin_users where admin_users.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.admin_users where admin_users.user_id = auth.uid()
  ));

drop policy if exists "admins can delete books" on public.books;
create policy "admins can delete books"
  on public.books
  for delete
  to authenticated
  using (exists (
    select 1 from public.admin_users where admin_users.user_id = auth.uid()
  ));

drop policy if exists "users can read their admin row" on public.admin_users;
create policy "users can read their admin row"
  on public.admin_users
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "public can read thumbnails" on storage.objects;
create policy "public can read thumbnails"
  on storage.objects
  for select
  using (bucket_id = 'thumbnails');

drop policy if exists "admins can upload thumbnails" on storage.objects;
create policy "admins can upload thumbnails"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'thumbnails'
    and exists (
      select 1 from public.admin_users where admin_users.user_id = auth.uid()
    )
  );

drop policy if exists "admins can update thumbnails" on storage.objects;
create policy "admins can update thumbnails"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'thumbnails'
    and exists (
      select 1 from public.admin_users where admin_users.user_id = auth.uid()
    )
  )
  with check (
    bucket_id = 'thumbnails'
    and exists (
      select 1 from public.admin_users where admin_users.user_id = auth.uid()
    )
  );

drop policy if exists "admins can delete thumbnails" on storage.objects;
create policy "admins can delete thumbnails"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'thumbnails'
    and exists (
      select 1 from public.admin_users where admin_users.user_id = auth.uid()
    )
  );
