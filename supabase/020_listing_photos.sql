-- Optional picture on a website listing. Run once.
begin;
alter table public.listing_submissions add column if not exists image text;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
  values ('listing-photos','listing-photos',true,1048576,array['image/webp','image/png','image/jpeg']) on conflict (id) do nothing;
drop policy if exists listing_photo_add on storage.objects;
create policy listing_photo_add on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- On approval, carry the picture to the published record.
create or replace function public.copy_listing_photo() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status::text = 'approved' and new.image is not null then
    update public.projects set image = new.image where slug = 'submission-' || new.id;
    update public.opportunities set image = new.image where title = new.title and image is null;
  end if;
  return null;
end $$;
drop trigger if exists copy_listing_photo on public.listing_submissions;
create constraint trigger copy_listing_photo after update on public.listing_submissions
  deferrable initially deferred for each row execute function public.copy_listing_photo();
commit;
notify pgrst, 'reload schema';
