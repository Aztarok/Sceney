begin;

create schema if not exists sceney_private;
revoke all on schema sceney_private from public;
grant usage on schema sceney_private to authenticated;

-- Validate the same ordered item format for the app and direct Data API writes.
create function sceney_private.valid_playlist_items(playlist_id uuid, items jsonb)
returns boolean
language plpgsql immutable strict
set search_path = ''
as $$
declare
  item jsonb;
  item_id text;
  item_title text;
  item_url text;
  seen_ids text[] := '{}';
begin
  if jsonb_typeof(items) <> 'array' then return false; end if;
  if jsonb_array_length(items) > 250 then return false; end if;

  for item in select value from jsonb_array_elements(items) loop
    if jsonb_typeof(item) <> 'object'
       or jsonb_typeof(item->'id') is distinct from 'string'
       or jsonb_typeof(item->'title') is distinct from 'string' then
      return false;
    end if;
    item_id := item->>'id';
    item_title := item->>'title';
    if item_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or item_id = any(seen_ids)
       or char_length(item_title) not between 1 and 120
       or item_title ~ '^[[:space:]]|[[:space:]]$|[[:cntrl:]]' then
      return false;
    end if;
    seen_ids := array_append(seen_ids, item_id);

    if item ? 'path' then
      if item - array['id','title','path'] <> '{}'::jsonb
         or jsonb_typeof(item->'path') is distinct from 'string'
         or item->>'path' <> playlist_id::text || '/' || item_id then
        return false;
      end if;
    else
      item_url := item->>'url';
      if item - array['id','title','url'] <> '{}'::jsonb
         or jsonb_typeof(item->'url') is distinct from 'string'
         or char_length(item_url) > 4096
         or item_url !~ '^https://([A-Za-z0-9._~-]+|\[[0-9A-Fa-f:.]+\])(:[0-9]{1,5})?([/?#]|$)'
         or item_url ~ '[[:space:][:cntrl:]]' or strpos(item_url, chr(92)) > 0 then
        return false;
      end if;
    end if;
  end loop;
  return true;
end;
$$;
revoke all on function sceney_private.valid_playlist_items(uuid, jsonb) from public;
grant execute on function sceney_private.valid_playlist_items(uuid, jsonb) to authenticated;

create table public.playlists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120
    and title !~ '^[[:space:]]|[[:space:]]$|[[:cntrl:]]'),
  is_public boolean not null default false,
  items jsonb not null default '[]'::jsonb check (sceney_private.valid_playlist_items(id, items)),
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index playlists_owner_updated on public.playlists (owner_id, updated_at desc);
create index playlists_public_updated on public.playlists (updated_at desc) where is_public;

create function sceney_private.bump_playlist_revision()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := clock_timestamp();
  return new;
end;
$$;
revoke all on function sceney_private.bump_playlist_revision() from public;
create trigger bump_playlist_revision before update on public.playlists
for each row execute function sceney_private.bump_playlist_revision();

alter table public.playlists enable row level security;
revoke all on public.playlists from public, anon, authenticated;
grant select on public.playlists to anon, authenticated;
grant insert (title), update (title, items, is_public), delete on public.playlists to authenticated;

create policy "Read public playlists" on public.playlists for select to anon, authenticated
using (is_public);
create policy "Read own playlists" on public.playlists for select to authenticated
using (owner_id = (select auth.uid()));
create policy "Create own private playlists" on public.playlists for insert to authenticated
with check (owner_id = (select auth.uid()) and not is_public
  and coalesce((select auth.jwt()->>'is_anonymous'), 'false') = 'false');
create policy "Edit own playlists" on public.playlists for update to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));
create policy "Delete own playlists" on public.playlists for delete to authenticated
using (owner_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('playlist-media', 'playlist-media', false, 52428800, array['audio/*', 'video/*']);

-- Restrictive policies keep this bucket private even if another app has a
-- permissive policy on storage.objects. Other buckets keep their own policies.
create policy "Use the playlist media bucket" on storage.objects for all to anon, authenticated
using (bucket_id = 'playlist-media') with check (bucket_id = 'playlist-media');

create policy "Add files to own playlists" on storage.objects as restrictive for insert to anon, authenticated
with check (
  bucket_id <> 'playlist-media' or (
    owner_id = (select auth.uid()::text)
    and name ~ '^[0-9a-f-]{36}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and exists (
      select 1 from public.playlists p
      where p.id::text = split_part(storage.objects.name, '/', 1)
        and p.owner_id = (select auth.uid())
    )
  )
);
create policy "Read owned or published playlist files" on storage.objects as restrictive for select to anon, authenticated
using (
  bucket_id <> 'playlist-media' or owner_id = (select auth.uid()::text) or exists (
    select 1 from public.playlists p
    where p.id::text = split_part(storage.objects.name, '/', 1) and p.is_public
      and p.owner_id::text = storage.objects.owner_id
      and p.items @> jsonb_build_array(jsonb_build_object('path', storage.objects.name))
  )
);
-- A replacement receives a fresh item ID and object path.
create policy "Keep playlist files immutable" on storage.objects as restrictive for update to anon, authenticated
using (bucket_id <> 'playlist-media') with check (bucket_id <> 'playlist-media');
create policy "Remove unused playlist uploads" on storage.objects as restrictive for delete to anon, authenticated
using (
  bucket_id <> 'playlist-media' or (
    owner_id = (select auth.uid()::text) and not exists (
      select 1 from public.playlists p
      where p.id::text = split_part(storage.objects.name, '/', 1)
        and p.items @> jsonb_build_array(jsonb_build_object('path', storage.objects.name))
    )
  )
);

commit;
