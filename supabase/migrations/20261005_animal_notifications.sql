-- In-app notifications for gallery likes/comments.
-- Does not alter animals, animal_likes, animal_comments, or existing RLS on those tables.

create table if not exists public.animal_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  actor_user_id uuid not null references public.profiles (id) on delete cascade,
  animal_id uuid not null references public.animals (id) on delete cascade,
  comment_id uuid references public.animal_comments (id) on delete set null,
  type text not null check (type in ('like', 'comment', 'reply')),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists animal_notifications_user_created_idx
  on public.animal_notifications (user_id, created_at desc);

create index if not exists animal_notifications_user_unread_idx
  on public.animal_notifications (user_id)
  where is_read = false;

-- One like notification per actor → recipient → animal (unlike does not delete it).
create unique index if not exists animal_notifications_like_unique
  on public.animal_notifications (user_id, actor_user_id, animal_id)
  where type = 'like';

alter table public.animal_notifications enable row level security;

drop policy if exists animal_notifications_select_own on public.animal_notifications;
create policy animal_notifications_select_own
  on public.animal_notifications
  for select
  to authenticated
  using (user_id = auth.uid());

create or replace function public.animal_notification_is_read_only(proposed public.animal_notifications)
returns boolean
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select exists (
    select 1
    from public.animal_notifications stored
    where stored.id = proposed.id
      and stored.user_id = proposed.user_id
      and stored.actor_user_id = proposed.actor_user_id
      and stored.animal_id = proposed.animal_id
      and stored.comment_id is not distinct from proposed.comment_id
      and stored.type = proposed.type
      and stored.created_at is not distinct from proposed.created_at
  );
$$;

revoke all on function public.animal_notification_is_read_only(public.animal_notifications) from public;
grant execute on function public.animal_notification_is_read_only(public.animal_notifications) to authenticated;

drop policy if exists animal_notifications_update_own_read on public.animal_notifications;
create policy animal_notifications_update_own_read
  on public.animal_notifications
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and public.animal_notification_is_read_only(animal_notifications)
  );
