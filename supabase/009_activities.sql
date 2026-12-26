alter table public.site_content drop constraint if exists site_content_kind_check;
alter table public.site_content add constraint site_content_kind_check check (kind in ('faq','partner','story','team','media','activity'));
