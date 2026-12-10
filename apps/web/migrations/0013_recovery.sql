-- The recovery sheet (03-trust-release-security.md, section 4.2): one single-use code per person,
-- printed and kept with the will, stored only as an HMAC. Making a new sheet replaces the code.
create table afterword.recovery_codes (
  user_id text primary key references afterword.users(id) on delete cascade,
  mac text not null unique,
  created_at timestamptz not null default now()
);

-- A recovery under way: the sheet's code was right, and a sign-in code went to the new address.
-- It belongs to the browser that asked, as a sign-in code does.
create table afterword.recoveries (
  asker text primary key,
  user_id text not null references afterword.users(id) on delete cascade,
  new_email text not null,
  expires_at timestamptz not null
);
