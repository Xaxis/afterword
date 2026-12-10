-- The isolation check (03-trust-release-security.md, section 5.4): when someone long in the circle
-- is removed within 30 days of someone new joining, the newcomer's first stretch without money and
-- property grows from 7 days to 14.
alter table afterword.members add column settle_days integer not null default 7
  check (settle_days between 7 and 30);
