-- Apply only to a dedicated Champion Academy project.
begin;
create table public.learning_profiles (
 id uuid primary key default gen_random_uuid(),
 parent_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
 nickname text not null check (char_length(nickname) between 1 and 30),
 created_at timestamptz not null default now(),
 unique(id,parent_id)
);
create table public.learning_progress (
 profile_id uuid primary key,
 parent_id uuid not null default auth.uid(),
 state jsonb not null default '{}'::jsonb check (jsonb_typeof(state)='object'),
 revision bigint not null default 0,
 updated_at timestamptz not null default now(),
 foreign key(profile_id,parent_id) references public.learning_profiles(id,parent_id) on delete cascade
);
alter table public.learning_profiles enable row level security;
alter table public.learning_progress enable row level security;
revoke all on public.learning_profiles,public.learning_progress from anon,authenticated;
grant select,insert,update,delete on public.learning_profiles,public.learning_progress to authenticated;
create policy own_profiles on public.learning_profiles for all to authenticated using (parent_id=(select auth.uid())) with check (parent_id=(select auth.uid()));
create policy own_progress on public.learning_progress for all to authenticated using (parent_id=(select auth.uid())) with check (parent_id=(select auth.uid()));
commit;
