-- Staff names are letters only (login identity). Name+PIN uniqueness is enforced in the app.
alter table staff drop constraint if exists staff_name_letters;
alter table staff add constraint staff_name_letters check (name ~ '^[[:alpha:]]+$');
