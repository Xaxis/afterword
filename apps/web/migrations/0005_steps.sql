-- "Make it count" (docs/research/08-legal-pathways.md, section 5.5): the steps a person reports
-- done on an entry's pathway, like "witnesses: done 3 May 2026". It is content, so it is sealed
-- with the plan's key; a person sets it on the site, an assistant never does.
alter table afterword.items add column steps_sealed text;
