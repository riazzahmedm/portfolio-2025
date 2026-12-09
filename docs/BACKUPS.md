# Backups

The data lives only in the Supabase project, so it is copied out every week. Two copies exist:

1. **Cloud (the one that matters):** `.github/workflows/weekly-backup.yml` runs every Sunday night on GitHub's servers, exports every table and every uploaded photo with `scripts/backup-db.mjs`, encrypts the result and stores it in a private **Cloudflare R2** bucket under `weekly/`. Only the latest 4 backups are kept (about 40 MB each, a month of history); older ones are deleted after each upload. A failed run emails the repository owner.
2. **The Mac (a convenience):** a launchd job (`~/Library/LaunchAgents/com.riaz.portfolio-backup.plist`) saves an unencrypted copy to `~/Backups/portfolio/` every Monday 10:00.

## One-time setup of the cloud copy
1. Cloudflare dashboard, R2: create a bucket (for example `riaz-portfolio-backups`). Keep it private (no public access, no custom domain).
2. R2, Manage API tokens: create a token with **Object Read & Write**, limited to that bucket. Note the Access Key ID, the Secret Access Key and the Account ID.
3. GitHub, repo Settings, Secrets and variables, Actions: add the repository secrets `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` and `BACKUP_PASSPHRASE` (a long random phrase).
4. **Save `BACKUP_PASSPHRASE` in a password manager.** Without it the backups cannot be opened.
5. Actions tab, "Weekly backup", Run workflow, to test. A new file should appear in the bucket.

Never put these values in a file in the repo (it is public). If the Supabase project is ever replaced, update `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` here, or the job will back up the wrong (or no) database.

## Open a backup
Download `portfolio-<date>.tgz.enc` from the bucket (dashboard, or `aws s3 cp ... --endpoint-url https://<account-id>.r2.cloudflarestorage.com`), then:

```bash
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in portfolio-2026-12-13.tgz.enc -out backup.tgz   # asks for the passphrase
tar -xzf backup.tgz     # a folder per date: one JSON file per table, and files/<bucket>/... for photos
```

## Restore into a new database
Create the project and run `supabase/full-schema.sql` (see `docs/NEW-DATABASE.md`), then load each `<table>.json` back (the rows keep their ids) and upload the `files/<bucket>/` photos into the buckets of the same name. Check the counts against the old project afterwards.
