-- Notes (docs/product/flows.md, "Notes and photos"): a photo, a PDF, typed text or an email, read
-- into suggestions a person checks. A capture is "open" while its files arrive, "held" when an
-- email came from someone the plan doesn't take notes from, and is deleted after 30 days.
alter table afterword.captures drop constraint captures_status_check;
alter table afterword.captures add constraint captures_status_check
  check (status in ('open', 'held', 'reading', 'ready', 'done', 'failed'));
alter table afterword.captures
  add column source text not null default 'photo' check (source in ('photo', 'typed', 'email')),
  add column member_id text references afterword.members(id) on delete set null,
  add column from_sealed text,
  add column subject_sealed text,
  add column email_id text unique,
  add column held_reason text,
  add column attempts integer not null default 0,
  add column claimed_at timestamptz,
  -- Lines that looked like a password or full number, left out before the note was kept.
  add column left_out integer not null default 0;
create index captures_waiting on afterword.captures (status) where status in ('reading', 'open');

-- Notes by email: each plan's own address, and who may send to it (the planner decides).
alter table afterword.plans
  add column notes_address text unique,
  add column notes_from text not null default 'off' check (notes_from in ('off', 'planner', 'helpers'));

-- A person's own AI key, sealed with the master key, used to read their plans' notes.
alter table afterword.users
  add column ai_provider text check (ai_provider in ('anthropic', 'openai')),
  add column ai_model text,
  add column ai_key_sealed text,
  add column ai_key_hint text;

-- Each signed webhook is handled once.
create table afterword.inbound_events (
  svix_id text primary key,
  received_at timestamptz not null default now()
);
alter table afterword.inbound_events
  add column plan_id text references afterword.plans(id) on delete cascade,
  add column email_id text,
  add column attempts integer not null default 0,
  add column taken_at timestamptz;
create index inbound_waiting on afterword.inbound_events (received_at) where taken_at is null;
