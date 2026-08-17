-- ============================================================================
-- Perfil do usuário — schema + storage
-- Rode este script UMA VEZ no Supabase → SQL Editor.
-- Seguro para re-execução (idempotente com IF NOT EXISTS / on conflict).
-- ============================================================================

-- a) Colunas de avatar e background no perfil --------------------------------
alter table profiles
  add column if not exists avatar_url       text,
  add column if not exists background_url   text,
  add column if not exists background_title text;  -- nome do filme/série da capa (legenda)

-- b) Top 5 favoritos manuais (filmes e séries) ------------------------------
create table if not exists profile_favorites (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles(id) on delete cascade,
  movie_id   uuid not null references movies(id)   on delete cascade,
  media_type text not null check (media_type in ('movie','tv')),
  position   int  not null check (position between 1 and 5),
  created_at timestamptz default now(),
  unique (user_id, media_type, position),
  unique (user_id, movie_id)
);

alter table profile_favorites enable row level security;

-- leitura: qualquer usuário autenticado (perfis de família são visíveis)
drop policy if exists "fav read" on profile_favorites;
create policy "fav read" on profile_favorites
  for select using (auth.role() = 'authenticated');

-- escrita: somente o dono do registro
drop policy if exists "fav insert" on profile_favorites;
create policy "fav insert" on profile_favorites
  for insert with check (user_id = auth.uid());

drop policy if exists "fav update" on profile_favorites;
create policy "fav update" on profile_favorites
  for update using (user_id = auth.uid());

drop policy if exists "fav delete" on profile_favorites;
create policy "fav delete" on profile_favorites
  for delete using (user_id = auth.uid());

-- c) Bucket de Storage para avatar/background (leitura pública) --------------
insert into storage.buckets (id, name, public)
values ('profile-media', 'profile-media', true)
on conflict (id) do nothing;

-- upload/replace somente na "pasta" do próprio uid:
--   caminho = {uid}/avatar.<ext>  |  {uid}/background.<ext>
drop policy if exists "pm upload" on storage.objects;
create policy "pm upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'profile-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "pm update" on storage.objects;
create policy "pm update" on storage.objects
  for update to authenticated
  using (bucket_id = 'profile-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "pm read" on storage.objects;
create policy "pm read" on storage.objects
  for select using (bucket_id = 'profile-media');

-- d) Timestamp para "últimos adicionados aos Desejos" -----------------------
alter table watchlist add column if not exists created_at timestamptz default now();
