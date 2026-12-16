# Application verification

## Pending live checks

Use two standard accounts with separate sessions and disposable records. Record the outcome and HTTP status for each check. Do not include cookies, credentials, tokens or private notes.

- [ ] Compare Application in the Anythink data model with the supplied contract. Confirm required fields, allowed status values, whether dates accept null, and the relationship to Company. Check the owner convention against the numeric profile ID as text.
- [ ] From each account create a company, then create an application. Reload and verify the job title, company, status, dates, notes and job link. Confirm that clearing an existing date persists. Check invalid calendar dates and non-HTTP(S) links.
- [ ] Check the project's authenticated API documentation or a redacted response for the list envelope, generated positive IDs, date representations and company relationship representation. Confirm that `page=1&pageSize=1` and page 2 return different entries when two exist. Verify that totals exclude the other user's records.
- [ ] With more than ten entries, combine text search with a status filter. Check counts, pagination, clearing filters, no matches and deleting the last item on a page. Repeat at phone width.
- [ ] Change the status and company, reload and verify both. Cancel deletion, then confirm it. Verify that a 204 has no body and the record is gone after reloading.
- [ ] Verify session renewal during a save and ensure it does not duplicate the application. Switch accounts and check that no previous user's applications, company choices or notes survive.
- [ ] Verify both directions of account isolation for list, detail, edit and delete. Confirm submitted owners are rejected and that another user's company cannot be selected on create or reassignment. Check persisted state separately. A CSRF or authentication failure leaves the ownership check inconclusive.
- [ ] Confirm independent Anythink row-level enforcement and complete the [company security checklist](company-verification.md). A BFF denial alone cannot establish provider enforcement.
- [ ] Remove disposable applications before their test companies.
