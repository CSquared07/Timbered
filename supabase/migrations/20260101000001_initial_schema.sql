-- Timbered: initial schema (Phase 1)
-- Paste into Supabase > SQL Editor > New query > Run.
-- Safe to read through first: every table has row-level security (RLS) ON.

-- ============ PROFILES ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text,
  bio text,
  avatar_url text,
  experience text check (experience in ('beginner','intermediate','advanced','expert')),
  role text not null default 'member' check (role in ('member','creator','admin')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles are public to read" on public.profiles for select using (true);
create policy "users edit own profile" on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

-- Auto-create a profile when someone signs up
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username)
  values (new.id, 'user_' || substr(replace(new.id::text,'-',''),1,10));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper: is the current user an admin?
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ============ PROJECTS ============
create table public.projects (
  id bigint generated always as identity primary key,
  slug text unique not null,
  author_id uuid references public.profiles(id) on delete set null,
  title text not null check (char_length(title) between 3 and 120),
  description text,
  category text not null,
  difficulty smallint not null check (difficulty between 1 and 4),
  active_hours numeric(6,1) not null check (active_hours >= 0),
  est_cost_usd numeric(8,2) not null check (est_cost_usd >= 0),
  primary_wood text,
  is_paid boolean not null default false,
  is_demo boolean not null default false,          -- sample content, shown with a label
  status text not null default 'draft' check (status in ('draft','published','removed')),
  save_count int not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_status_idx on public.projects(status, published_at desc);
create index projects_category_idx on public.projects(category);
alter table public.projects enable row level security;
create policy "anyone reads published projects" on public.projects for select
  using (status = 'published' or author_id = auth.uid() or public.is_admin());
create policy "users create own projects" on public.projects for insert
  with check (author_id = auth.uid() and is_demo = false);
create policy "authors edit own projects" on public.projects for update
  using (author_id = auth.uid() or public.is_admin());
create policy "authors delete own projects" on public.projects for delete
  using (author_id = auth.uid() or public.is_admin());

create table public.project_materials (
  id bigint generated always as identity primary key,
  project_id bigint not null references public.projects(id) on delete cascade,
  name text not null,
  species text,                       -- 'cedar', 'pine', ... or null for hardware/supplies
  min_length_in numeric(7,2) default 0,
  min_width_in numeric(7,2) default 0,  -- width or diameter
  quantity int not null default 1 check (quantity > 0),
  est_price_usd numeric(8,2) not null default 0,
  sort_order int not null default 0
);
create index project_materials_project_idx on public.project_materials(project_id);

create table public.project_tools (
  id bigint generated always as identity primary key,
  project_id bigint not null references public.projects(id) on delete cascade,
  tool_name text not null,
  is_required boolean not null default true
);
create index project_tools_project_idx on public.project_tools(project_id);

-- Materials and tools follow their project's visibility and ownership
alter table public.project_materials enable row level security;
alter table public.project_tools enable row level security;
create policy "read materials of visible projects" on public.project_materials for select
  using (exists (select 1 from public.projects p where p.id = project_id));
create policy "authors manage materials" on public.project_materials for all
  using (exists (select 1 from public.projects p where p.id = project_id and (p.author_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.projects p where p.id = project_id and (p.author_id = auth.uid() or public.is_admin())));
create policy "read tools of visible projects" on public.project_tools for select
  using (exists (select 1 from public.projects p where p.id = project_id));
create policy "authors manage tools" on public.project_tools for all
  using (exists (select 1 from public.projects p where p.id = project_id and (p.author_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.projects p where p.id = project_id and (p.author_id = auth.uid() or public.is_admin())));

-- ============ MY WORKSHOP (private) ============
create table public.workshop_items (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  species text not null,
  material_type text not null default 'lumber',   -- lumber, log, slab, plywood, reclaimed, scrap
  length_in numeric(7,2) not null check (length_in > 0),
  width_in numeric(7,2) not null check (width_in > 0),   -- width or diameter
  thickness_in numeric(7,2),
  quantity int not null default 1 check (quantity > 0),
  condition text,
  notes text,
  created_at timestamptz not null default now()
);
create index workshop_items_user_idx on public.workshop_items(user_id);

create table public.workshop_tools (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  tool_name text not null,
  primary key (user_id, tool_name)
);

alter table public.workshop_items enable row level security;
alter table public.workshop_tools enable row level security;
create policy "own workshop items only" on public.workshop_items for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own workshop tools only" on public.workshop_tools for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ============ SAVED PROJECTS ============
create table public.saved_projects (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  project_id bigint not null references public.projects(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, project_id)
);
alter table public.saved_projects enable row level security;
create policy "own saves only" on public.saved_projects for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Keep save_count accurate without letting users edit it directly
create or replace function public.bump_save_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.projects set save_count = save_count + 1 where id = new.project_id;
  else
    update public.projects set save_count = greatest(save_count - 1, 0) where id = old.project_id;
  end if;
  return null;
end $$;
create trigger saved_projects_count after insert or delete on public.saved_projects
  for each row execute function public.bump_save_count();
