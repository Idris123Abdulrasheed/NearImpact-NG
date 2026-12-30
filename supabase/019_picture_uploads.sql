-- Only admins with "content" access add site pictures; the server checks type and size too. Run once, after 015.
begin;
drop policy if exists site_admin_upload on storage.objects;
create policy site_admin_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'site' and (select public.can_manage('content')));
update storage.buckets set file_size_limit = 1048576, allowed_mime_types = array['image/webp','image/png','image/jpeg'] where id = 'site';
commit;
