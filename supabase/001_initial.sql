-- Run once in a NEW Supabase project's SQL editor. This creates no users or sample CVs.
-- RLS enforces recruiter isolation, including requests sent directly to Supabase.
create extension if not exists pgcrypto;

create or replace function public.valid_job_criteria(value jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare category text; total integer := 0; weight numeric;
begin
  if jsonb_typeof(value) is distinct from 'object'
     or not (value ?& array['title','department','location','employment','description','requiredSkills','preferredSkills','minYears','educationRequirement','technologies','requiredTasks','preferredTasks','weights','mandatory'])
     or jsonb_typeof(value->'title') is distinct from 'string'
     or length(value->>'title') not between 3 and 120
     or length(value->>'description') not between 20 and 12000
     or (value->>'employment') not in ('Full-time','Part-time','Contract','Internship')
     or jsonb_typeof(value->'minYears') is distinct from 'number'
     or (value->>'minYears')::numeric not between 0 and 60
     or jsonb_typeof(value->'weights') is distinct from 'object'
     or not ((value->'weights') ?& array['skills','experience','projects','education']) then return false; end if;
  foreach category in array array['title','department','location','employment','description','educationRequirement'] loop
    if jsonb_typeof(value->category) is distinct from 'string' then return false; end if;
  end loop;
  foreach category in array array['skills','experience','projects','education'] loop
    if jsonb_typeof(value->'weights'->category) is distinct from 'number' then return false; end if;
    weight := (value->'weights'->>category)::numeric;
    if weight < 0 or weight > 100 or trunc(weight) <> weight then return false; end if;
    total := total + weight::integer;
  end loop;
  foreach category in array array['requiredSkills','preferredSkills','technologies','requiredTasks','preferredTasks','mandatory'] loop
    if jsonb_typeof(value->category) is distinct from 'array' or jsonb_array_length(value->category) > 50 then return false; end if;
  end loop;
  return coalesce(total = 100, false);
exception when others then return false;
end $$;

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  criteria jsonb not null check (public.valid_job_criteria(criteria)),
  created_at timestamptz not null default now(),
  unique(id, owner_id)
);

create table public.candidates (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  filename text not null check (length(filename) between 1 and 200),
  storage_path text not null unique,
  status text not null default 'Uploaded' check (status in ('Uploaded','Extracting','Checking','Scored','Failed')),
  eligibility text not null default 'Needs Review' check (eligibility in ('Eligible','Needs Review','Not Eligible')),
  profile jsonb,
  score jsonb,
  source_text text check (length(source_text) <= 100000),
  error text check (length(error) <= 2000),
  review_status text not null default 'Unreviewed' check (review_status in ('Unreviewed','Reviewed','Excluded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (job_id, owner_id) references public.jobs(id, owner_id) on delete cascade,
  check (storage_path = owner_id::text || '/' || job_id::text || '/' || id::text || '.pdf'
      or storage_path = owner_id::text || '/' || job_id::text || '/' || id::text || '.docx'),
  check (profile is null or (jsonb_typeof(profile) = 'object' and profile->>'schemaVersion' = '1.0')),
  check (score is null or jsonb_typeof(score) = 'object'),
  check (status <> 'Scored' or (profile is not null and score is not null))
);

create index jobs_owner_created_idx on public.jobs(owner_id, created_at desc);
create index candidates_owner_job_idx on public.candidates(owner_id, job_id, created_at desc);

alter table public.jobs enable row level security;
alter table public.candidates enable row level security;

create policy "Recruiters read own jobs" on public.jobs for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Recruiters create own jobs" on public.jobs for insert to authenticated with check ((select auth.uid()) = owner_id);
-- Job rules are immutable in v1: create a new job to change scoring criteria.
create policy "Recruiters read own candidates" on public.candidates for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Recruiters upload to own jobs" on public.candidates for insert to authenticated with check (
  (select auth.uid()) = owner_id
  and exists (select 1 from public.jobs j where j.id = job_id and j.owner_id = (select auth.uid()))
);
create policy "Recruiters update own candidates" on public.candidates for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id and exists (select 1 from public.jobs j where j.id = job_id and j.owner_id = (select auth.uid())));

revoke all on public.jobs, public.candidates from anon;
grant select, insert on public.jobs to authenticated;
grant select, insert, update on public.candidates to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cvs', 'cvs', false, 4194304, array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document']);

create policy "Recruiters upload private CVs" on storage.objects for insert to authenticated with check (
  bucket_id = 'cvs'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and array_length(storage.foldername(name), 1) = 2
  and storage.filename(name) ~ '^[0-9a-f-]{36}\.(pdf|docx)$'
  and exists (select 1 from public.jobs j where j.id::text = (storage.foldername(name))[2] and j.owner_id = (select auth.uid()))
);
create policy "Recruiters read private CVs" on storage.objects for select to authenticated using (
  bucket_id = 'cvs'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (select 1 from public.jobs j where j.id::text = (storage.foldername(name))[2] and j.owner_id = (select auth.uid()))
);
-- Needed to clean up a failed record insert. There is no public delete route in v1.
create policy "Recruiters remove own private CVs" on storage.objects for delete to authenticated using (
  bucket_id = 'cvs' and (storage.foldername(name))[1] = (select auth.uid())::text
);

comment on table public.candidates is 'Private recruiter-owned review records. RLS isolates tenants; authenticated recruiters control their own records. Scores are review aids, not tamper-proof hiring certifications.';
