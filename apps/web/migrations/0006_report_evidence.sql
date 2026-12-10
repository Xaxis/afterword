-- What a lone reporter gives when nobody else can confirm a death: an obituary link or the
-- funeral home's name, sealed with the plan's key like the note (docs/research/03, section 1.6).
alter table afterword.reports add column evidence_sealed text;
