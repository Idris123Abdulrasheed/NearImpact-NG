-- Run AFTER you have approved the real records. Hides the demo content (reversible).
-- p013 (your Kogi career talk) is kept.
update public.projects set status='rejected' where slug ~ '^p0(0[1-9]|1[0-24-8])$';
update public.opportunities set status='rejected' where source_url is null and apply_url is null
  and title in ('Climate Fellowship ''26','Young SDG Leaders Program','Global Leaders Fellowship','Women in Tech Fellowship','Youth Impact Fund');
