-- ClipLink schema (see PRDs/development.md §3). Run in Supabase SQL editor or via CLI.

create extension if not exists "pgcrypto";

-- Profiles (1:1 with auth.users)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  bio text,
  role text not null default 'creator' check (role in ('creator', 'editor')),
  price_min integer,
  price_max integer,
  price_range jsonb,
  stripe_connect_account_id text,
  stripe_connect_onboarding_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.portfolios (
  id uuid primary key default gen_random_uuid(),
  editor_id uuid not null references public.profiles (id) on delete cascade,
  video_url text not null,
  title text,
  thumbnail_url text,
  category text,
  created_at timestamptz not null default now()
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text,
  budget_min integer,
  budget_max integer,
  reference_video_url text,
  deadline_at timestamptz,
  status text not null default 'open',
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references public.jobs (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.conversation_participants (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (conversation_id, user_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text,
  message_type text not null default 'text' check (message_type in ('text', 'offer')),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references public.conversations (id) on delete set null,
  creator_id uuid not null references public.profiles (id) on delete cascade,
  editor_id uuid not null references public.profiles (id) on delete cascade,
  job_id uuid references public.jobs (id) on delete set null,
  title text,
  amount_cents integer not null,
  currency text not null default 'usd',
  revisions_included integer not null default 0,
  deliver_by timestamptz,
  status text not null default 'pending' check (status in ('pending', 'funded', 'released', 'canceled')),
  stripe_checkout_session_id text,
  stripe_payment_intent_id text,
  stripe_transfer_id text,
  delivery_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index portfolios_editor_id_idx on public.portfolios (editor_id);
create index jobs_creator_id_idx on public.jobs (creator_id);
create index messages_conversation_id_idx on public.messages (conversation_id);
create index orders_conversation_id_idx on public.orders (conversation_id);

alter table public.profiles enable row level security;
alter table public.portfolios enable row level security;
alter table public.jobs enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;
alter table public.orders enable row level security;

create policy "profiles_select_all" on public.profiles for select using (true);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);

create policy "portfolios_select_all" on public.portfolios for select using (true);
create policy "portfolios_insert_own" on public.portfolios for insert with check (auth.uid() = editor_id);
create policy "portfolios_update_own" on public.portfolios for update using (auth.uid() = editor_id);
create policy "portfolios_delete_own" on public.portfolios for delete using (auth.uid() = editor_id);

create policy "jobs_select_all" on public.jobs for select using (true);
create policy "jobs_insert_creator" on public.jobs for insert with check (auth.uid() = creator_id);
create policy "jobs_update_own" on public.jobs for update using (auth.uid() = creator_id);

create policy "conversations_select_participant" on public.conversations for select using (
  exists (
    select 1 from public.conversation_participants cp
    where cp.conversation_id = conversations.id and cp.user_id = auth.uid()
  )
);
create policy "conversations_insert_auth" on public.conversations for insert with check (auth.role() = 'authenticated');

create policy "cp_select_own" on public.conversation_participants for select using (user_id = auth.uid());
create policy "cp_insert_own" on public.conversation_participants for insert with check (user_id = auth.uid());

create policy "messages_select_participant" on public.messages for select using (
  exists (
    select 1 from public.conversation_participants cp
    where cp.conversation_id = messages.conversation_id and cp.user_id = auth.uid()
  )
);
create policy "messages_insert_participant" on public.messages for insert with check (
  sender_id = auth.uid()
  and exists (
    select 1 from public.conversation_participants cp
    where cp.conversation_id = messages.conversation_id and cp.user_id = auth.uid()
  )
);

create policy "orders_select_parties" on public.orders for select using (
  creator_id = auth.uid() or editor_id = auth.uid()
);
create policy "orders_insert_editor" on public.orders for insert with check (editor_id = auth.uid());
create policy "orders_update_parties" on public.orders for update using (
  creator_id = auth.uid() or editor_id = auth.uid()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.create_conversation(p_other_user uuid, p_job_id uuid default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  cid uuid;
begin
  if p_other_user is null or p_other_user = auth.uid() then
    raise exception 'invalid participant';
  end if;
  insert into public.conversations (job_id) values (p_job_id) returning id into cid;
  insert into public.conversation_participants (conversation_id, user_id) values (cid, auth.uid());
  insert into public.conversation_participants (conversation_id, user_id) values (cid, p_other_user);
  return cid;
end;
$$;

grant execute on function public.create_conversation(uuid, uuid) to authenticated;

alter publication supabase_realtime add table public.messages;
