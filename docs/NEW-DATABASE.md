# Setting up a new database (Supabase)

Use this when the database is lost or you need a fresh one. The old project (`lbdclifolhxmvlzctltd`, "Portfolio") was deleted in December 2026 by a co-owner of the organisation it lived in; see `docs/NEXT-STEPS.md`. It takes about 15 minutes. Never paste keys into chat, email or a commit.

## 1. Create the project (in an organisation only you belong to)
1. supabase.com/dashboard, open the **Riaz** organisation (you are its only member), then **New project**.
2. Name **Portfolio**. Region: the closest to your visitors (Mumbai for India). Generate a strong **database password** and save it in your password manager (the app does not use it, but you need it for emergencies).
3. Wait about two minutes until the project is ready.

## 2. Create the tables (one paste)
1. Open **SQL Editor**, **New query**.
2. Paste the whole of [`supabase/full-schema.sql`](../supabase/full-schema.sql) and press **Run**. It says "Success".
3. Paste the check query from the bottom of that file and run it. **Every row must show `rls_on = true` and `policies = 0`.** That means the public key can read and write nothing.

## 3. Site URL now; customer sign-in emails later
1. **Authentication, URL Configuration**: set **Site URL** to `https://riazz.vercel.app` (you can also add `http://localhost:3000/**` and `http://localhost:3100/**` under Redirect URLs for local testing).
2. **The shop's customer sign-in is NOT ready after this step, and that is expected.** The shop signs customers in with a typed code from an email, but Supabase's built-in email sender (a) cannot edit the email text, so the message contains only a link and no code, and (b) is meant for testing and only reliably delivers to members of your own organisation. Everything else on the site (movies, places, blog, art, admin) does not use email and works without this.
3. **When you want real customers to check out**, do this (not needed to get the site back):
   - **Authentication, Emails, SMTP Settings**: connect your own mail sender. The simplest is a Gmail account with an **app password** (host `smtp.gmail.com`, port 465; needs 2-step verification on that Google account; about 500 emails a day). For a branded sender, use a service such as Resend or Brevo with your own domain.
   - Then **Authentication, Emails (Templates)**: open **Confirm signup** and **Magic Link** and put the code in the body, for example `Your sign-in code is <strong>{{ .Token }}</strong>`.
   - Test with a real customer email address before announcing the shop.
   - Note: the old project's emails (for example the sign-in email of 25 November 2026) were the plain link version, so customer sign-in may never have worked for real customers there either. Test checkout end to end.

## 4. Point the app at it
1. **Project Settings, API**: copy the **Project URL**, the **anon** key and the **service_role** key.
2. Put the three values in `.env.local` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`). Keep `ADMIN_PASSWORD`, `ADMIN_COOKIE_SECRET` and `TMDB_API_KEY` as they are.
3. In **Vercel**, project **immersive-portfolio-app**, Settings, Environment Variables: change the same three for Production, Preview and Development, then **Redeploy**.
4. The service_role key is a master key. It lives only in `.env.local` and Vercel. It never goes into the browser, the repo or a screenshot.

## 5. Check it
Run the app (`npm run dev`) and open `/movies`, `/places`, `/blog`, `/shop`, `/travel`. They should load empty, with no errors. Sign in to `/admin` and add one test item to each area, then delete it. (Customer sign-in needs the email setup in section 3 and is tested separately.)

## 6. Bring the content back
- **Movies and Watch Later:** export your data from Letterboxd (Settings, Import & Export, Export Your Data), then run `node --env-file=.env.local scripts/restore-letterboxd.mjs <unzipped folder>`. TMDB fills in posters and details. Personal vibes and notes are re-entered.
- **Blog:** rewrite or paste the posts in `/blog/admin` and re-upload the photos. Short Everest day notes survive in `public/flythrough/ebc.html`.
- **Art and shop:** upload the original artwork again and re-create the products and prices. Check your bank or UPI history for any real orders you need to follow up.
- **Travel map:** `node --env-file=.env.local scripts/seed-travel.mjs --write` loads the places and journeys from `scripts/travel-seed.local.json`, a file git ignores (it holds exact dates). Without that file, restore `travel_places.json` and `travel_journeys.json` from a backup.
- **Been there, lists, series:** re-enter (it goes quickly).

## 7. Protect it
- Turn on **two-factor authentication** on your Supabase account (Account, Security) and keep the organisation to yourself.
- Do not delete or "tidy" projects in the dashboard without checking the project's reference (`SUPABASE_URL`) first.
- **Back up regularly:** `node scripts/backup-db.mjs ~/Backups/portfolio` saves every table and every photo. Run it weekly and after big edits, and keep a copy off this machine (iCloud Drive or an external drive). The files are private; never commit them.
- Free projects pause after a week of no activity; keep it active, or upgrade if the site is important.
