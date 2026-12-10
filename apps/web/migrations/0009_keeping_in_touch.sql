-- Keeping in touch (docs/product/flows.md, section 18).
-- "Your plan, six months on": how often Afterword writes to the planner when the plan hasn't been
-- changed or opened in that long. Null: never.
alter table afterword.plans add column nudge_months integer default 6 check (nudge_months in (3, 6, 12));
alter table afterword.plans add column nudged_at timestamptz;
-- "Check on me": off (null) unless the planner chooses how many months of silence. Then check-ins
-- on days 0, 7, 14 and 21 of a round, and the circle asked to check on them on day 30. A round ends
-- when the planner is seen. Only the hash of the round's "I'm fine" link is kept.
alter table afterword.plans add column check_on_months integer check (check_on_months in (3, 6, 12));
alter table afterword.plans add column checkin_started_at timestamptz;
alter table afterword.plans add column checkins_sent integer not null default 0;
alter table afterword.plans add column circle_asked_at timestamptz;
alter table afterword.plans add column fine_hash text;
-- Once a year a trusted contact is told they still are (03-trust-release-security.md, 1.3).
alter table afterword.members add column reminded_at timestamptz;
