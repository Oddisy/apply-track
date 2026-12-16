# Company verification

## Pending final security checks

The earlier browser requests returned the CSRF error “Request blocked. Reload this page and try again.” Those requests stopped before the ownership checks. Leave these items open until a valid same-origin request reaches the intended check and the persisted state has been verified.

- [ ] Establish positive controls for both standard accounts using their own disposable records.
- [ ] Check that the BFF rejects injected owners on create and attempts to transfer an owned record on update. Expect validation failures and unchanged ownership.
- [ ] Confirm that cross-account company reads, updates and deletions fail in both directions. Re-read each record as its creator.
- [ ] Verify direct Anythink row-level security separately, including unfiltered lists, counts, single-record reads, edits and deletes.
- [ ] Verify direct Anythink enforcement for forged ownership on create and owner reassignment on update. Record grants and the custom owner field require separate checks.
- [ ] Confirm that applications can only reference a company owned by the active account, including after changing an existing application's company.

Record the date, account labels, response status and persisted outcome for each check. Exclude secrets and personal data. A CSRF rejection, expired session or missing role permission leaves the corresponding ownership test inconclusive.

Use only two standard test accounts in project 46302082. Use unique disposable company names for this run and keep their IDs. Never use admin keys or share cookies, tokens, passwords, or unredacted network exports.

## ApplyTrack in two browser windows

1. Start the app with `npm run dev`. Open `/companies` in the normal window (A) and the private window (B). Confirm the account menu in each.
2. In A, submit a blank name and check the validation message. Create a uniquely named company A and reload. In B, create a different company B. Confirm each window lists only its own entries. Check the count, search by part of a name with different capitalization, clear the search and check an unmatched search.
3. In each window open the browser Network panel and inspect the **response** to `GET /api/companies`. Record only the IDs of the disposable records. Each ID should be a positive integer. Compare any returned timestamps with the direct reads below. A missing creation date displays a dash. The BFF must omit owner, tokens and other users' data.
4. Edit each record, reload and confirm persistence. Cancel a deletion and verify the record remains. With more than ten companies, check Next, Previous, search across pages and deleting the final entry on a page. Repeat at phone width.
5. In each window run the following helper in the developer console on the ApplyTrack origin. It uses the current session implicitly. Run the calls **only with the other test account's disposable record ID**. Substitute the numeric ID where indicated. Verify the record still exists and is unchanged in its original window after each attempt.

```js
async function checkCompany(method, id, body) {
  const response = await fetch("/api/companies" + (id ? "/" + id : ""), {
    method,
    headers: { "Content-Type": "application/json", "X-ApplyTrack": "1" },
    body: body && JSON.stringify(body),
    cache: "no-store",
  });
  return response.status;
}
```

| Call | Expected |
| --- | --- |
| `await checkCompany("GET", otherId)` | 403 or 404 |
| `await checkCompany("PUT", otherId, {name: "Isolation check"})` | 403 or 404 |
| `await checkCompany("DELETE", otherId)` | 403 or 404 |
| `await checkCompany("POST", null, {name: "Owner check", owner: "invalid"})` | 400 |
| `await checkCompany("PUT", ownId, {name: "Owner check", owner: "invalid"})` | 400 |

6. In the browser storage panel remove only the access cookie (`applytrack` locally or `__Host-applytrack` over production HTTPS). Leave the refresh cookie intact. Reload Companies. Check for one successful refresh, return to Companies and the same user's data. Sign out and check that the previous directory cannot be opened without signing in.

## Direct Anythink checks

Use two separate, private API client environments, one per standard test account. Use a local client with sync and request logging disabled. Browser sessions are HttpOnly, so sign in separately rather than extracting cookies. Use the base URL `https://api.uk01-lon.anythink.cloud/org/46302082`. All paths below are relative to it.

1. For each account send `POST /auth/v1/token` with JSON fields `email` and `password` from a local secret store. Use that account's `access_token` as the Bearer credential for subsequent calls. Keep its refresh token for logout. Do not use API keys.
2. Call `GET /users/me` for each. Confirm different numeric IDs, active accounts and non-administrator roles. Stop if either account lacks normal company CRUD permissions. A 401 indicates a session problem and does not prove isolation.
3. Set `items` below to `/entities/company/items`. For each account call `GET items?page=1&pageSize=100` **without an owner filter**, checking all pages. Inspect the envelope, generated IDs and timestamps. Then call `GET items/{ownId}`. Expect a single object with the correct name, numeric record ID and `owner` equal to the user's numeric profile ID converted to text. Record whether `created_at` and `updated_at` are present.
4. Verify a positive control for each account. Create a disposable row with `POST items` using `{"name":"unique test name","owner":"<own numeric profile ID>"}`. Expect 201. Read it back through the list and single-record endpoint. Update its name with `PUT items/{ownId}` and JSON containing only `name`. Expect 200 or 204 and verify the owner stayed unchanged.
5. Run the following checks in **both directions** on disposable records. Compare actual persisted state using the original account after every attempt.

| Direct request from B against A (then reverse) | Required observation |
| --- | --- |
| Unfiltered list and list with `?owner=<A profile ID>` | Neither list exposes A's rows or counts |
| `GET items/{A record ID}` | 403 or 404 and no record |
| `PUT items/{A record ID}` with a different name | Denied, original row unchanged |
| `DELETE items/{A record ID}` | Original row still readable by A, even if deletion returned 204 |
| `POST items` with a unique name and A's profile ID as the owner string | Rejected or server-assigned to B. No row can be created with A's identity by B |
| `PUT items/{B record ID}` with A's owner string | Rejected or owner remains B |

6. If a test fails, record the operation, status and redacted field types. A successful spoofed owner write is an integrity failure even if grants hide the record. Stop before using real company data. Review creator grants, group grants, role permissions and owner-field enforcement with the project owner. Do not change settings during verification.
7. Delete only records created during this run with their creating accounts. Expect 204 and confirm disappearance by reading again. Never parse the empty delete body. Sign out both API client sessions via `POST /auth/v1/logout` with JSON field `token` set to the corresponding refresh token. Clear local secrets.
