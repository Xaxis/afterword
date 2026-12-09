-- Afterword's first schema. Everything lives in the "afterword" schema. The app connects as its own
-- role (afterword_app), which the migrator creates and grants only what it needs; Supabase's API
-- roles get nothing (docs/product/security-model.md).

create schema if not exists afterword;

-- People who can sign in. An address is stored lowercased; it is the person's sign-in.
create table afterword.users (
  id text primary key,
  email text not null unique,
  name text,
  created_at timestamptz not null default now(),
  seen_at timestamptz
);

-- Emailed sign-in codes, stored only as an HMAC, bound to the browser that asked.
create table afterword.auth_codes (
  email_key text not null,
  asker text not null,
  mac text not null,
  expires_at timestamptz not null,
  tries integer not null default 0,
  primary key (email_key, asker)
);

-- Fixed-window rate limits: one row per bucket.
create table afterword.rate_limits (
  bucket text primary key,
  count integer not null,
  reset_at timestamptz not null
);

create table afterword.sessions (
  id text primary key,
  token_hash text not null unique,
  user_id text not null references afterword.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now(),
  idle_until timestamptz not null,
  ends_at timestamptz not null,
  user_agent text,
  ip_prefix text,
  method text,
  passkey_id text
);
create index sessions_user on afterword.sessions (user_id);

create table afterword.passkeys (
  id text primary key,
  user_id text not null references afterword.users(id) on delete cascade,
  credential_id text not null unique,
  public_key text not null,
  counter bigint not null default 0,
  transports jsonb not null default '[]'::jsonb,
  device_type text not null,
  backed_up boolean not null default false,
  aaguid text,
  name text not null,
  waits_until timestamptz,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
create index passkeys_user on afterword.passkeys (user_id);

create table afterword.webauthn_challenges (
  key text not null,
  purpose text not null,
  challenge text not null,
  user_id text,
  expires_at timestamptz not null,
  primary key (key, purpose)
);

-- A plan: one person's. Its content key is sealed under the master key; deleting the plan deletes
-- the key, so every sealed value of the plan (in backups too) can no longer be opened.
create table afterword.plans (
  id text primary key,
  planner_user_id text references afterword.users(id) on delete set null,
  -- What the plan is called in lists: "Margaret's plan". Sealed with the plan's key.
  name_sealed text not null,
  data_key text not null,
  -- none | incapacity | death: what has been released (docs/product/security-model.md, Release).
  release_state text not null default 'none' check (release_state in ('none', 'incapacity', 'death')),
  released_at timestamptz,
  -- How long a report waits for the planner before anything is released.
  wait_days integer not null default 7 check (wait_days between 3 and 30),
  -- The last time the planner did anything: shown to the circle as reassurance, never as a trigger.
  planner_seen_at timestamptz,
  -- State and US state code shape which documents apply; optional.
  home_state text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revision bigint not null default 0
);

-- The circle: who is around a plan, and what each may do. A member may not have an account yet
-- (an invitation waiting), so user_id is optional and the address is kept.
create table afterword.members (
  id text primary key,
  plan_id text not null references afterword.plans(id) on delete cascade,
  user_id text references afterword.users(id) on delete set null,
  email text not null,
  name_sealed text not null,
  relationship_sealed text,
  -- planner: the person whose plan it is. helper: adds and changes things now.
  -- trusted: sees nothing now unless shared; can report; receives on release.
  role text not null check (role in ('planner', 'helper', 'trusted')),
  executor boolean not null default false,
  invited_by text references afterword.users(id) on delete set null,
  invite_hash text unique,
  invite_expires_at timestamptz,
  invite_sent_at timestamptz,
  accepted_at timestamptz,
  removed_at timestamptz,
  -- A helper added by someone other than the planner waits for the planner's yes.
  approved_at timestamptz,
  created_at timestamptz not null default now()
);
create index members_plan on afterword.members (plan_id);
create index members_user on afterword.members (user_id);
create unique index members_live_email on afterword.members (plan_id, email) where removed_at is null;
create unique index members_one_planner on afterword.members (plan_id) where role = 'planner' and removed_at is null;

-- Everything in a plan is an item of a kind from the taxonomy (packages/core/src/taxonomy.ts).
-- Its title and fields are sealed with the plan's key. Section, kind and sharing stay readable,
-- because access and progress are decided from them.
create table afterword.items (
  id text primary key,
  plan_id text not null references afterword.plans(id) on delete cascade,
  section text not null,
  kind text not null,
  title_sealed text not null,
  data_sealed text not null,
  -- {"now": "me"|"helpers"|"circle", "after": "circle"|"executor"|"people"|"none",
  --  "people": [member ids], "incapacity": bool}
  sharing jsonb not null,
  -- "done" once the person says so; "draft" from a reading until confirmed.
  status text not null default 'done' check (status in ('done', 'draft')),
  source text,
  created_by text,
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  rev integer not null default 1,
  deleted_at timestamptz,
  deleted_by text
);
create index items_plan on afterword.items (plan_id, section);

-- Things the person has said they don't have or don't need ("I don't have a pension").
create table afterword.skips (
  plan_id text not null references afterword.plans(id) on delete cascade,
  kind text not null,
  by_user text,
  at timestamptz not null default now(),
  primary key (plan_id, kind)
);

-- Files: photos, scans and PDFs. The bytes are encrypted with their own key (sealed under the
-- plan's key) and kept in private storage; the name is sealed too.
create table afterword.files (
  id text primary key,
  plan_id text not null references afterword.plans(id) on delete cascade,
  item_id text references afterword.items(id) on delete set null,
  capture_id text,
  name_sealed text not null,
  mime text not null,
  size integer not null,
  sha256 text not null,
  file_key text not null,
  created_by text,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index files_plan on afterword.files (plan_id);
create index files_item on afterword.files (item_id);

-- Capture: photos of notes or a document, read by the model into suggested entries that a person
-- checks before anything is saved.
create table afterword.captures (
  id text primary key,
  plan_id text not null references afterword.plans(id) on delete cascade,
  created_by text,
  status text not null default 'reading' check (status in ('reading', 'ready', 'done', 'failed')),
  note_sealed text,
  reading_sealed text,
  model text,
  error text,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  done_at timestamptz
);
create index captures_plan on afterword.captures (plan_id);

-- Reports that the planner has died or can no longer act. Nothing is released until the wait is
-- over with no word from the planner, and a second trusted person has confirmed (or the wait is
-- doubled when nobody else can).
create table afterword.reports (
  id text primary key,
  plan_id text not null references afterword.plans(id) on delete cascade,
  kind text not null check (kind in ('incapacity', 'death')),
  reported_by text not null references afterword.members(id) on delete cascade,
  note_sealed text,
  status text not null default 'waiting' check (status in ('waiting', 'released', 'cancelled')),
  confirmed_by text references afterword.members(id) on delete set null,
  confirmed_at timestamptz,
  release_at timestamptz not null,
  created_at timestamptz not null default now(),
  cancelled_at timestamptz,
  cancelled_by text,
  released_at timestamptz,
  reminded_at timestamptz
);
create index reports_plan on afterword.reports (plan_id);
create unique index reports_one_waiting on afterword.reports (plan_id) where status = 'waiting';

-- What happened in a plan, who did it and through what. The app may add and read, never change or
-- delete (grants below); erase_plan is the only way rows leave, with the plan itself.
create table afterword.events (
  id bigserial primary key,
  plan_id text,
  at timestamptz not null default now(),
  actor_id text not null,
  actor_label text not null,
  via text not null,
  action text not null,
  target text,
  detail jsonb not null default '{}'::jsonb
);
create index events_plan on afterword.events (plan_id, id desc);

-- OAuth for the MCP connector (docs/product/mcp.md). Grants belong to a person, not a plan.
create table afterword.oauth_clients (
  id text primary key,
  name text not null,
  redirect_uris text[] not null,
  created_at timestamptz not null default now()
);

create table afterword.oauth_grants (
  id text primary key,
  client_id text not null,
  user_id text not null references afterword.users(id) on delete cascade,
  email text not null,
  label text not null,
  scopes text[] not null,
  redirect_uri text not null,
  code_hash text unique,
  code_challenge text,
  code_expires_at timestamptz,
  access_hash text unique,
  access_expires_at timestamptz,
  refresh_hash text unique,
  prev_refresh_hash text,
  refresh_expires_at timestamptz,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  ends_at timestamptz not null,
  revoked_at timestamptz
);
create index oauth_grants_user on afterword.oauth_grants (user_id);

create table afterword.api_tokens (
  id text primary key,
  user_id text not null references afterword.users(id) on delete cascade,
  label text not null,
  scopes text[] not null,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz
);

-- Erasing a plan is the one path that removes its history: the plan's key goes with the row, so
-- every sealed value already copied anywhere stays unreadable.
create or replace function afterword.erase_plan(p_id text) returns void
language plpgsql security definer
set search_path = pg_catalog
as $$
begin
  delete from afterword.events where plan_id = p_id;
  delete from afterword.plans where id = p_id;
end;
$$;
