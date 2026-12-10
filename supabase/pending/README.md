# Pending database changes

Files in this directory are deliberately outside `supabase/migrations` and are not applied by `supabase db push`.

**Do not apply these changes to the current Supabase project `pgpjlqpelxbunmxodgdj`.** The Asrar-e Azal test site and production site currently share this project. Applying a migration here would change production behavior.

Move a pending SQL file into `supabase/migrations` only after a separate test Supabase project is provisioned, the test site is confirmed to use it, and the migration has been reviewed and tested there.
