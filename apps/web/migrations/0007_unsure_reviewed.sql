-- "I'm not sure" beside "I don't have one": an essential to find out, readable like a skip.
alter table afterword.skips add column unsure boolean not null default false;
-- When someone last looked at an entry and said it's still right (01-domain.md: "last reviewed").
alter table afterword.items add column reviewed_at timestamptz;
