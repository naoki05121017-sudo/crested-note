-- Animal likes for みんなのクレス. Tied to animals.id, not photos.
-- Does not alter animals, comments, weights, or existing animal RLS.

create table if not exists public.animal_likes (
  animal_id uuid not null references public.animals (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (animal_id, user_id)
);

create index if not exists animal_likes_animal_idx
  on public.animal_likes (animal_id);

alter table public.animal_likes enable row level security;

drop policy if exists animal_likes_select_own on public.animal_likes;
create policy animal_likes_select_own
  on public.animal_likes
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists animal_likes_insert_own on public.animal_likes;
create policy animal_likes_insert_own
  on public.animal_likes
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists animal_likes_delete_own on public.animal_likes;
create policy animal_likes_delete_own
  on public.animal_likes
  for delete
  to authenticated
  using (user_id = auth.uid());
