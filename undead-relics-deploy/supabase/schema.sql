-- UndeadRelics Supabase Schema
-- Run this once in Supabase Dashboard -> SQL Editor -> New Query -> Run

-- 1. Key-value JSONB table for store catalog, settings, lore & anonymous analytics
create table if not exists public.site_documents (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS) with NO public/anon policies:
-- Only server-side API routes using SUPABASE_SERVICE_ROLE_KEY can read/write.
alter table public.site_documents enable row level security;

-- 2. Public Storage bucket for uploaded product & logo images
insert into storage.buckets (id, name, public)
values ('relic-images', 'relic-images', true)
on conflict (id) do nothing;

-- Allow public read-only access to images in the relic-images bucket
-- (Uploads/deletes are performed server-side with the service role key only)
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'Public read relic-images'
  ) then
    create policy "Public read relic-images"
      on storage.objects for select
      using (bucket_id = 'relic-images');
  end if;
end $$;
