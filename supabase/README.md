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

For an existing deployment, apply files in [`migrations/`](./migrations) in filename order. The quote-review migration adds shared review state, review history, and its RPC functions.

- In Supabase SQL Editor, run the selected migration file.

The migration also requests a PostgREST schema-cache reload.

## 2. Import existing Spreadsheet rows

Export the `users`, `categories`, `projects`, `vendors`, and `quotes` sheets as CSV, then import each CSV into its matching Supabase table using **Table Editor -> Import data from CSV**. Preserve the exact header names, including camel-case columns such as `createdAt` and `projectId`. Import `categories` and `projects` before their dependent rows. Keep original IDs unchanged.

Before importing:

- Make sure timestamp values are ISO-8601 (for example `2026-01-31T12:30:00Z`); use an empty CSV cell for nullable timestamps.
- Keep `amount` numeric or blank.
- Keep `active` as `true` or `false`, and `role` as `requester` or `approver`.
- Verify that at least one active approver exists in `users`.
- Do not import the header row as a data row.

The app will deny sign-in to Google accounts not present as active rows in `users`.

## 3. Deploy and verify

Deploy the updated app with the server environment variables set. Sign in with an active user, then verify bootstrap, history, and one create/update/archive flow. New attachments are stored in the private `vendor-files` bucket and served through expiring signed URLs. Existing attachment links remain unchanged and continue to point to their current provider; moving the actual old Drive files into Storage is a separate file migration.

The old Apps Script backend is no longer called by the application. Keep the existing Spreadsheet and Apps Script deployment until the imported data and app behavior have been verified.
