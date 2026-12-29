# Supabase setup and data migration

The app now stores procurement records in Supabase. Google sign-in remains on Firebase; Firebase ID tokens are verified by the server, which uses the Supabase service-role key for database and Storage operations. Never expose the service-role key in browser code or a `VITE_` variable.

## 1. Create the Supabase schema

1. Create a Supabase project and open **SQL Editor**.
2. Run [`schema.sql`](./schema.sql).
   For an existing deployment, run the updated script again to add the shared review tables and RPC functions.
3. In **Project Settings -> API**, copy the project URL and the `service_role` key.
4. Configure these server environment variables locally or in the hosting provider:

   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `FIREBASE_PROJECT_ID` (optional when `firebase-applet-config.json` is deployed)

   A placeholder template is in [`.env.example`](../.env.example). Keep real credentials out of source control.

### Apply later database changes

For an existing deployment, apply files in [`migrations/`](./migrations) in filename order. These migrations add shared quote-review state, vendor reviews with evidence files, finished-project metadata, and history entries for quote edits.

- In Supabase SQL Editor, run the selected migration file.

The migration also requests a PostgREST schema-cache reload.

## 2. Set up a separate production environment

- Create a new Supabase project for production and run only `schema.sql` (it already includes the migrations).
- Create a new Firebase project, add a Web app, enable Google sign-in, and add the production domain under **Authentication -> Settings -> Authorized domains**.
- In the hosting provider's **Production** environment, set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `FIREBASE_PROJECT_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID`. Redeploy afterwards, because `VITE_*` values are fixed at build time.

Before running any SQL, check the project name in the dashboard. The local Supabase CLI may be linked to another project, so do not use `supabase db push` or `db reset` for this.

## 3. Import existing Spreadsheet rows

1. Ask users to stop editing the old Spreadsheet app.
2. Export the `users`, `categories`, `projects`, `vendors`, and `quotes` sheets as CSV into `docs/old-data/`, named `[PROD] Pantau Vendor - <sheet>.csv`.
3. Run `python3 scripts/build-seed-sql.py`. It writes `docs/old-data/seed-production.sql` and prints the excluded rows and row counts.
4. Review that output, then run the SQL file in the production **SQL Editor**. It is a single transaction and expects empty tables.
5. Compare row counts with the script output.

The script excludes projects with `[TEST]` in the name and quotes whose project is test or missing, lowercases emails (sign-in matches lowercase only), and drops blank rows. It stops on invalid data. The CSVs and SQL file contain personal data and are ignored by git.

The app will deny sign-in to Google accounts not present as active rows in `users`.

## 4. Deploy and verify

Deploy the updated app with the server environment variables set. Sign in with an active user, then verify bootstrap, history, and one create/update/archive flow. New attachments are stored in the private `vendor-files` bucket and served through expiring signed URLs. Existing attachment links remain unchanged and continue to point to their current provider; moving the actual old Drive files into Storage is a separate file migration.

The old Apps Script backend is no longer called by the application. Keep the existing Spreadsheet and Apps Script deployment until the imported data and app behavior have been verified.
