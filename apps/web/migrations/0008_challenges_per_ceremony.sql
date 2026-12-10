-- A passkey challenge per ceremony, not per browser: a second sign-in tab (or prompt) used to
-- replace the first one's challenge, so the first failed. Each stays usable once until it expires;
-- putChallenge keeps the newest few per browser and purpose.
alter table afterword.webauthn_challenges drop constraint webauthn_challenges_pkey;
alter table afterword.webauthn_challenges add primary key (key, purpose, challenge);
