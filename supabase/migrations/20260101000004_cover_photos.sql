-- Cover photos for projects. Re-runnable.
alter table public.projects add column if not exists cover_path text;
alter table public.projects drop constraint if exists projects_cover_path_chk;
alter table public.projects add constraint projects_cover_path_chk
  check (cover_path is null or cover_path ~ '^[0-9a-f-]{36}/[0-9a-f]{24}\.jpg$');

-- Public-read bucket: JPEG only, 1.5 MB max per file (the site shrinks photos before uploading).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('covers', 'covers', true, 1572864, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 1572864, allowed_mime_types = array['image/jpeg'];

-- People may add, list and delete files only inside their own folder (folder name = their user id). Admins may do so anywhere.
drop policy if exists "covers read own" on storage.objects;
drop policy if exists "covers insert own" on storage.objects;
drop policy if exists "covers delete own" on storage.objects;
create policy "covers read own" on storage.objects for select to authenticated
  using (bucket_id = 'covers' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "covers insert own" on storage.objects for insert to authenticated
  with check (bucket_id = 'covers' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "covers delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'covers' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
