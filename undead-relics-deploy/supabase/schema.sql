-- UndeadRelics Supabase Schema
-- Run this once in Supabase Dashboard -> SQL Editor -> New Query -> Run

create table if not exists public.site_documents (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_documents enable row level security;

grant usage on schema public to service_role;
grant all on table public.site_documents to service_role;

insert into storage.buckets (id, name, public)
values ('relic-images', 'relic-images', true)
on conflict (id) do nothing;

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
