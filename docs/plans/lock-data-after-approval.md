# Approval locks and "Selesaikan Project"

## Current state
The first version of this plan is partly implemented and uncommitted: server guards,
`hiddenApprovals`, `src/lib/locks.ts`, lint and build. No UI locking yet. Some of those guards
now have to be relaxed.

## Rules
- **Project name:** locked once any category is approved (including History). "Lembar
  Perbandingan Penawaran" stays editable.
- **Approved category:** requester can add vendors (they start pending) and edit all rows.
  The approved row stays approved and gugur rows stay gugur. The approved document is
  read-only, but its offer amount can be changed. Deleting or archiving approved/gugur rows
  stays blocked.
- **Vendor profiles:** editable again. Delete stays blocked for vendors with approved or gugur data.
- **Approver:** can still ACC a new pending vendor (switches the winner) or Batalkan ACC.
- **Selesai:** requester only. Needs at least one category and every active (not archived to
  History) category approved. Pending vendors do not block it.
- **Finished project:** read-only except the comparison sheet, for both roles. Archive/restore of
  the whole project stays allowed. Vendor profiles are not part of the project.
- **Reopen:** requester only; status returns to "Sudah ACC".

## Already done (still valid)
- [x] `updateProject`: reject a changed name in a project with an approval.
- [x] `deleteQuote`, `archiveVendorQuote`: reject approved/gugur rows in an approved category.
- [x] `addQuote`/`updateQuote`: status whitelist.
- [x] `bootstrap` returns `hiddenApprovals`; type added.

## Tasks

### 1. Database
- [x] New migration and `supabase/schema.sql`: `projects."finishedAt" timestamptz`,
      `projects."finishedBy" text`. Update `supabase/README.md` if it lists migrations.

### 2. Server (`server/procurement.ts`)
- [x] `addQuote`: remove the approved-category block.
- [x] `updateQuote`: remove the approval block. For approved rows keep the stored document
      while allowing the amount to change.
- [x] `updateVendor`: remove the approval block.
- [x] `unarchiveVendorQuote`: block only restoring an approved row into a category that already
      has an approval.
- [x] `deleteVendor`: block for approved rows, gugur rows in approved categories, or any quote in
      a finished project. Pending-only vendors can be deleted.
- [x] New `finishProject` and `reopenProject` actions (requester only, added to
      `ALLOWED_ACTIONS`), with the finish conditions checked on the server.
- [x] Finished project returns 409 `PROJECT_FINISHED` for: rename, quote add/edit/delete/
      archive/restore, package archive/restore, ACC, Batalkan ACC, review, revised, review reset.

### 3. Client data
- [x] Types: `finishedAt`/`finishedBy` on `Project`.
- [x] API calls and `App.tsx` handlers for finish and reopen.
- [x] `src/lib/locks.ts`: drop the vendor-profile lock; keep project and category locks.

### 4. Status "Selesai"
- [x] Add `finished` to `AckStatus`, its badge, and `getAckStatus`.
- [x] Use it in the project list, detail, History, and both status filters.

### 5. UI
- [ ] `ProjectFormDialog`: disable the name in a locked or finished project, with a hint.
- [x] `ProjectDetailPage`: "Selesaikan Project" button, disabled until eligible, with a
      confirmation.
- [x] `ProjectDetailPage` when finished: show "Aktifkan Kembali" and "Arsipkan"; hide
      "Edit Proyek", "Penawaran", and all row and package actions.
- [ ] `QuoteRowActions`: in approved categories, show Edit on all rows and hide Hapus and
      Arsipkan on approved and gugur rows.

### 6. "Tambah Penawaran Vendor" form (`QuoteFormDialog`)
- [ ] Remove the "Proyek" field. Show "Kategori Vendor" then "Vendor", both required.
- [ ] Each has a "+" button: new category (`CategoryFormDialog`), new vendor (`VendorFormDialog`,
      preselecting the chosen category).
- [ ] "Vendor" lists only the chosen category and is disabled until one is chosen. Changing the
      category clears the vendor.
- [ ] In edit mode both fields are locked and show the quote's own category.

### 7. Verify
- [x] `npm run lint` and `npm run build`.
- [ ] Exercise the server handler with stubbed Supabase/auth (no real data): new pending vendor
      in an approved category, approved price unchanged, finish conditions, finished blocks,
      sheet-only update, reopen.

## Notes
- The migration must be applied to Supabase before the new code is deployed.
- Guards are check-then-write; simultaneous actions could still race.
- Dashboard "ready" counts still skip approved categories, so a new pending vendor there is not
  counted. Not changed.
