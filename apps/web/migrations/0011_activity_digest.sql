-- "What others have done" (03-trust-release-security.md, 5.4 and recommendation 21): when the
-- planner was last sent the week's summary of what others did in their plan.
alter table afterword.plans add column digest_sent_at timestamptz;
