-- Release, as built (docs/product/security-model.md, "Passing a plan on"): a report needs a second
-- person's confirmation by a deadline, the planner gets an "I'm here" link that stops it without
-- signing in, and the reason a report ended is kept.
alter table afterword.reports alter column release_at drop not null;
alter table afterword.reports
  add column confirm_by timestamptz,
  add column cancel_hash text unique,
  add column cancel_reason text
    check (cancel_reason in ('planner', 'objected', 'withdrawn', 'expired')),
  add column reminders integer not null default 0;
create index reports_waiting on afterword.reports (status) where status = 'waiting';
