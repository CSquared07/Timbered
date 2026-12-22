-- Timbered: shared catalog, supplies inventory, project uploads (Phase 1, part 3)
-- Paste into Supabase > SQL Editor > New query > Run. Safe to run more than once.
-- Run AFTER 001_initial_schema.sql and 002_demo_projects.sql.

-- ============ PROJECTS: instructions + tamper protection ============
alter table public.projects add column if not exists instructions text
  check (instructions is null or char_length(instructions) <= 8000);

-- Stops ordinary users from editing fields they should never control (save counts, demo flag,
-- paid flag, author) or bringing back a project an admin removed. Admins and internal triggers are exempt.
create or replace function public.projects_guard() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if current_user not in ('authenticated', 'anon') or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.author_id := auth.uid();
    new.is_demo := false;
    new.is_paid := false;
    new.save_count := 0;
    if new.status not in ('draft', 'published') then new.status := 'draft'; end if;
  else
    new.author_id := old.author_id;
    new.is_demo := old.is_demo;
    new.is_paid := old.is_paid;
    new.save_count := old.save_count;
    if old.status = 'removed' then new.status := 'removed';
    elsif new.status not in ('draft', 'published') then new.status := old.status; end if;
  end if;
  if new.status = 'published' and new.published_at is null then new.published_at := now(); end if;
  return new;
end $$;
drop trigger if exists projects_guard_trg on public.projects;
create trigger projects_guard_trg before insert or update on public.projects
  for each row execute function public.projects_guard();

-- ============ SHARED CATALOG (tools and supplies) ============
create table if not exists public.catalog_items (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('tool', 'supply')),
  name text not null check (char_length(name) between 2 and 60),
  aliases text[] not null default '{}',
  status text not null default 'pending' check (status in ('approved', 'pending')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists catalog_items_kind_name on public.catalog_items (kind, lower(name));
alter table public.catalog_items enable row level security;

drop policy if exists "read approved or own catalog items" on public.catalog_items;
create policy "read approved or own catalog items" on public.catalog_items for select
  using (status = 'approved' or created_by = auth.uid() or public.is_admin());
drop policy if exists "suggest catalog items" on public.catalog_items;
create policy "suggest catalog items" on public.catalog_items for insert
  with check (created_by = auth.uid() and status = 'pending' and aliases = '{}');
drop policy if exists "admins edit catalog" on public.catalog_items;
create policy "admins edit catalog" on public.catalog_items for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins delete catalog" on public.catalog_items;
create policy "admins delete catalog" on public.catalog_items for delete using (public.is_admin());

-- Spam guard: one person can have at most 30 suggestions waiting for review.
create or replace function public.catalog_cap() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'pending' and not public.is_admin()
     and (select count(*) from public.catalog_items where created_by = new.created_by and status = 'pending') >= 30 then
    raise exception 'Too many suggestions waiting for review';
  end if;
  return new;
end $$;
drop trigger if exists catalog_cap_trg on public.catalog_items;
create trigger catalog_cap_trg before insert on public.catalog_items for each row execute function public.catalog_cap();

-- ============ MY WORKSHOP: supplies and hardware (private) ============
create table if not exists public.workshop_supplies (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  primary key (user_id, name)
);
alter table public.workshop_supplies enable row level security;
drop policy if exists "own workshop supplies only" on public.workshop_supplies;
create policy "own workshop supplies only" on public.workshop_supplies for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ============ DEMO DATA: line up supply names with the catalog ============
update public.project_materials set name = 'Hooks', quantity = 4 where name = 'Hooks (4)';
update public.project_materials set name = 'Wood screws' where species is null and name in ('Screws', 'Screws and glue');

-- ============ CATALOG SEED (approved) ============
insert into public.catalog_items (kind, name, aliases, status) values
 ('tool', 'Circular saw', array['skill saw','circ saw'], 'approved'),
 ('tool', 'Miter saw', array['mitre saw','chop saw'], 'approved'),
 ('tool', 'Table saw', array['tablesaw'], 'approved'),
 ('tool', 'Jigsaw', array['jig saw','saber saw'], 'approved'),
 ('tool', 'Bandsaw', array['band saw'], 'approved'),
 ('tool', 'Router', array['wood router','plunge router','trim router'], 'approved'),
 ('tool', 'Drill', array['power drill','cordless drill','drill driver'], 'approved'),
 ('tool', 'Impact driver', array['impact drill'], 'approved'),
 ('tool', 'Sander', array['orbital sander','random orbit sander','random orbital sander','palm sander','sanding block'], 'approved'),
 ('tool', 'Chisels', array['chisel','wood chisels'], 'approved'),
 ('tool', 'Hand saw', array['handsaw','pull saw','japanese saw','ryoba'], 'approved'),
 ('tool', 'Clamps', array['clamp','bar clamps','f clamps','pipe clamps'], 'approved'),
 ('tool', 'Carving knife', array['carving tools','whittling knife','carving knives'], 'approved'),
 ('tool', 'Tape measure', array['measuring tape','tape'], 'approved'),
 ('tool', 'Planer', array['thickness planer','hand planer'], 'approved'),
 ('tool', 'Jointer', array['wood jointer'], 'approved'),
 ('tool', 'Lathe', array['wood lathe'], 'approved'),
 ('tool', 'Pocket hole jig', array['kreg jig','pocket-hole jig'], 'approved'),
 ('supply', 'Wood screws', array['screws','wood screw'], 'approved'),
 ('supply', 'Deck screws', array['deck screw','exterior screws'], 'approved'),
 ('supply', 'Stainless screws', array['stainless steel screws'], 'approved'),
 ('supply', 'Nails', array['nail','finish nails','brad nails'], 'approved'),
 ('supply', 'Wood glue', array['glue','carpenters glue','titebond'], 'approved'),
 ('supply', 'Wood stain', array['stain'], 'approved'),
 ('supply', 'Exterior finish', array['outdoor finish','spar urethane','exterior sealer'], 'approved'),
 ('supply', 'Food-safe oil', array['mineral oil','butcher block oil','cutting board oil'], 'approved'),
 ('supply', 'Oil finish', array['danish oil','tung oil','linseed oil'], 'approved'),
 ('supply', 'Sandpaper', array['sanding paper','sandpaper sheets','sanding discs'], 'approved'),
 ('supply', 'Brackets', array['shelf brackets','bracket'], 'approved'),
 ('supply', 'Hooks', array['hook','coat hooks'], 'approved'),
 ('supply', 'Hinges', array['hinge'], 'approved'),
 ('supply', 'Paint', array['wood paint'], 'approved'),
 ('supply', 'Polyurethane', array['poly','varnish'], 'approved'),
 ('supply', 'Landscape fabric', array['weed barrier'], 'approved'),
 ('supply', 'Tea lights', array['tealights','tea light candles'], 'approved'),
 ('supply', 'Hairpin legs', array['hairpin table legs'], 'approved'),
 ('supply', 'Foam grip tape', array['grip tape'], 'approved')
on conflict (kind, (lower(name))) do nothing;

-- ============ SAVE A PROJECT (all-or-nothing) ============
-- The website calls this with already-checked data. Runs as the signed-in user, so row-level security still applies:
-- nobody can create or change a project that isn't theirs. The total cost is calculated here, not trusted from the browser.
create or replace function public.save_project(p_id bigint, p jsonb) returns bigint
language plpgsql security invoker set search_path = public as $$
declare
  pid bigint;
  v_status text := p->>'status';
  v_cost numeric;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if v_status is null or v_status not in ('draft', 'published') then raise exception 'Invalid status'; end if;
  select coalesce(sum((m->>'est_price_usd')::numeric), 0) into v_cost
    from jsonb_array_elements(coalesce(p->'materials', '[]'::jsonb)) m;

  if p_id is null then
    insert into public.projects (slug, author_id, title, description, category, difficulty, active_hours, est_cost_usd,
                                 primary_wood, instructions, status, published_at)
    values (p->>'slug', auth.uid(), p->>'title', nullif(p->>'description', ''), p->>'category',
            (p->>'difficulty')::smallint, (p->>'active_hours')::numeric, v_cost, nullif(p->>'primary_wood', ''),
            nullif(p->>'instructions', ''), v_status, case when v_status = 'published' then now() end)
    returning id into pid;
  else
    update public.projects set
      title = p->>'title', description = nullif(p->>'description', ''), category = p->>'category',
      difficulty = (p->>'difficulty')::smallint, active_hours = (p->>'active_hours')::numeric, est_cost_usd = v_cost,
      primary_wood = nullif(p->>'primary_wood', ''), instructions = nullif(p->>'instructions', ''), status = v_status,
      published_at = case when v_status = 'published' then coalesce(published_at, now()) else published_at end,
      updated_at = now()
    where id = p_id and author_id = auth.uid()
    returning id into pid;
    if pid is null then raise exception 'Project not found'; end if;
    delete from public.project_materials where project_id = pid;
    delete from public.project_tools where project_id = pid;
  end if;

  insert into public.project_materials (project_id, name, species, min_length_in, min_width_in, quantity, est_price_usd, sort_order)
  select pid, m->>'name', nullif(m->>'species', ''), coalesce((m->>'min_length_in')::numeric, 0),
         coalesce((m->>'min_width_in')::numeric, 0), coalesce((m->>'quantity')::int, 1),
         coalesce((m->>'est_price_usd')::numeric, 0), (ord - 1)::int
  from jsonb_array_elements(coalesce(p->'materials', '[]'::jsonb)) with ordinality as t(m, ord);

  insert into public.project_tools (project_id, tool_name, is_required)
  select pid, t->>'tool_name', coalesce((t->>'is_required')::boolean, true)
  from jsonb_array_elements(coalesce(p->'tools', '[]'::jsonb)) as x(t);

  return pid;
end $$;
