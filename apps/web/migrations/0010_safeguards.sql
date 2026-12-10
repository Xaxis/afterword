-- "I'm worried about June" (03-trust-release-security.md, section 5.4): a trusted contact pauses,
-- for 14 days, every change that would let anyone see or receive more of the plan. Who asked is
-- kept for the record; the planner is told someone did, never who.
alter table afterword.plans add column paused_until timestamptz;
alter table afterword.plans add column paused_by text references afterword.members(id) on delete set null;
