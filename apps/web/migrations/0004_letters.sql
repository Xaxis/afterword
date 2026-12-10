-- Letters for people outside the circle (docs/product/flows.md, "Letters outside the circle"): the
-- planner gives an email address for a letter; some days after the plan is passed on after a death,
-- Afterword emails that person a link to a page with only that letter. The address is sealed with
-- the plan's key; only the link's hash is kept, from the moment it is sent.
create table afterword.letter_sends (
  id text primary key,
  plan_id text not null references afterword.plans(id) on delete cascade,
  item_id text not null references afterword.items(id) on delete cascade,
  email_sealed text not null,
  link_hash text unique,
  sent_at timestamptz,
  opened_at timestamptz,
  created_by text,
  created_at timestamptz not null default now()
);
create index letter_sends_plan on afterword.letter_sends (plan_id);
create index letter_sends_waiting on afterword.letter_sends (plan_id) where sent_at is null;
