-- Eval Block: collections and evals, as modelled in src/lib/schema.ts.
-- Zod validates everything on the way in and out; these constraints catch writes that skip it.

create extension if not exists pg_trgm;

create table collections (
  id          text primary key,                       -- slug from slugify(name), never changes
  name        varchar(60)  not null check (btrim(name) <> ''),
  description varchar(200) not null default '',
  icon        text not null default 'book'
              check (icon in ('book', 'folder', 'briefcase', 'users', 'shield', 'star')),  -- COLLECTION_ICONS
  created_at  timestamptz not null default now(),
  check (id <> 'default')                             -- reserved for the built-in Default group
);

create table evals (
  id            text primary key,                     -- slug; kept on rename so links still work
  name          varchar(80)  not null check (btrim(name) <> ''),
  description   varchar(500) not null default '',
  model         text not null default 'jev-preview' check (model in ('jev-preview')),  -- MODELS
  collection_id text references collections (id) on delete set null,                 -- null = Default
  -- Record<checkId, Check>. json, not jsonb: jsonb re-sorts keys, and key order is check and option order.
  checks        json not null check (json_typeof(checks) = 'object'),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (id <> 'new')                                 -- /evals/new is a route
);

-- Grouping on the home page; also keeps ON DELETE SET NULL from scanning evals.
create index evals_collection_idx on evals (collection_id, created_at);

-- Keyword search across collections: (name || ' ' || description) ILIKE '%q%'.
-- Queries must use this exact expression for the index to apply.
create index evals_search_trgm on evals using gin ((name || ' ' || description) gin_trgm_ops);
