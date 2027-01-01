-- Run once. Direct publishing is removed: every collected item now waits for review.
-- The switch was the only thing this table held.
begin;
drop table if exists public.collector_settings;
commit;
notify pgrst, 'reload schema';
