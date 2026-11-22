-- Project case studies upgrade: rich text, media gallery, documents, links.
-- Run ONCE in the Supabase SQL Editor (safe to run again).

alter table public.projects
  add column if not exists role        text,
  add column if not exists project_url text,
  add column if not exists media       jsonb not null default '[]'::jsonb;

-- media = ordered list, each item looks like:
--   {"type":"image",    "url":"https://…", "title":"Caption"}
--   {"type":"video",    "url":"https://youtu.be/…  (or Vimeo / Loom / .mp4)", "title":"Demo"}
--   {"type":"document", "url":"https://…/file.pdf", "title":"Project brief"}
--   {"type":"link",     "url":"https://…", "title":"Live site", "description":"optional"}
-- The admin panel (Projects -> Edit) builds this list for you.

-- If you ever ran the older "gallery" add-on (project_images column), carry those images over.
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'projects' and column_name = 'project_images') then
    execute $q$
      update public.projects p
      set media = coalesce((
        select jsonb_agg(jsonb_build_object('type', 'image', 'url', trim(u), 'title', ''))
        from unnest(regexp_split_to_array(p.project_images, E'[\\n,]+')) as u
        where trim(u) <> ''
      ), '[]'::jsonb)
      where coalesce(p.project_images, '') <> '' and p.media = '[]'::jsonb
    $q$;
  end if;
end $$;

-- Public read access already exists for published projects (supabase-admin.sql),
-- and the "media" storage bucket is created by supabase-features.sql.
