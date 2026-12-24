-- Feeding logs + indexes for faster startup queries.
-- Additive only: no existing data is changed or deleted.

create table if not exists public.feeding_logs (
  id uuid primary key,
  animal_id uuid not null references public.animals (id) on delete cascade,
  fed_on text not null,
  food text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists feeding_logs_animal_fed_idx
  on public.feeding_logs (animal_id, fed_at desc, created_at desc);

alter table public.feeding_logs enable row level security;

drop policy if exists feeding_logs_all_own on public.feeding_logs;
create policy feeding_logs_all_own on public.feeding_logs
  for all to authenticated
  using (exists (select 1 from public.animals a where a.id = animal_id and a.user_id = auth.uid()))
  with check (exists (select 1 from public.animals a where a.id = animal_id and a.user_id = auth.uid()));

create index if not exists weight_logs_animal_weighed_idx
  on public.weight_logs (animal_id, weighed_on desc);

create index if not exists animal_genes_animal_idx
  on public.animal_genes (animal_id);

create index if not exists animals_user_updated_idx
  on public.animals (user_id, updated_at desc);

alter table public.profiles add column if not exists feeding_foods text[] not null default '{コオロギ,レパシー,Pangea,クレスミックス}';
