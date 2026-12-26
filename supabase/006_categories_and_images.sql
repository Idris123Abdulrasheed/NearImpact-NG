-- Run once, before pushing. (No begin/commit: new enum values need their own transaction.)
alter type public.opportunity_type add value if not exists 'scholarship';
alter type public.opportunity_type add value if not exists 'training';
alter type public.submission_type add value if not exists 'scholarship';
alter table public.opportunities add column if not exists image text;
notify pgrst, 'reload schema';
