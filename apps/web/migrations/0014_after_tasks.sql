-- "What to do now", after a death (research 01, section 8): who has taken on each task on the list
-- built from the plan, and who has done it. Keys only ("ssa", "acct:i_..."), never content: the
-- list itself is built from the plan each time, for whoever reads it.
create table afterword.after_tasks (
  plan_id text not null references afterword.plans(id) on delete cascade,
  key text not null check (key ~ '^[a-z]+(:i_[0-9A-Za-z]{14})?$'),
  claimed_by text references afterword.members(id) on delete set null,
  done_by text references afterword.members(id) on delete set null,
  done_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (plan_id, key)
);
