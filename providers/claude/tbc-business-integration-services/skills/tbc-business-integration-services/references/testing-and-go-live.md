# BIS – testing and going live

Sources:
- https://developers.tbcbank.ge/docs/bis-test-environment.md
- https://developers.tbcbank.ge/docs/bis-test-scenarios-accounts.md
- https://developers.tbcbank.ge/docs/bis-test-scenarios-transfers.md
- https://developers.tbcbank.ge/docs/bis-production-environment.md

## Sandbox

- Base URL: `https://test-api.tbcbank.ge`
- Credentials: developer portal app Key and Secret, with **BIS - Accounts - Test** and/or **BIS - Transfers - Test** enabled.
- The sandbox is **mocked**. Data is predefined, no real money moves, and **only the exact documented requests** give defined results. Other parameter combinations can return undefined results.

### Getting sandbox fixtures

The test pages list the sandbox IBANs, currencies, movement IDs, periods, and the request that triggers each scenario. This skill **deliberately doesn't copy those values**. Fetch the current values from the pages and keep them in test configuration (for example `tests/fixtures/tbc-sandbox.json` or CI variables), not in production code.

- Accounts: https://developers.tbcbank.ge/docs/bis-test-scenarios-accounts.md
- Transfers: https://developers.tbcbank.ge/docs/bis-test-scenarios-transfers.md

Accounts scenarios cover:
- movements for a set account and currency (GEL/USD)
- paging (`total` stays the same across pages and the last page is empty)
- movements by period only, and with no period
- a single movement by ID, including debit/credit pairs (`.1`/`.2` suffix)
- an empty result
- `403 NOT_AUTHORIZED`
- `500 GENERAL_ERROR`
- `400 USER_IS_NOT_ACTIVE`, which uses separate test credentials listed on the page. Load them from your test secret store and never commit them.
- statement in GEL/USD
- balance cases: standard, with overdraft, and with blocked funds

Transfers scenarios cover:
- each `transferType`
- multiple single orders
- a batch
- status for single and batch
- recovery by `transferExternalId` / `batchTransferExternalId`

### Suggested test matrix

- [ ] Token: valid credentials, wrong secret (expect 401), missing scope
- [ ] Movements: account + currency, period only, paging until the end, empty result, account without currency (expect a validation error)
- [ ] Balance: all three documented states; the code uses `availableBalance` as returned
- [ ] Single transfer: every type, a mix of valid and invalid orders (207 with both lists), duplicate external ID
- [ ] Batch: create, then poll status
- [ ] Lost response: simulate a timeout after POST, then recover by external ID without creating a duplicate
- [ ] Errors: 403, 500, and inactive user are each mapped to a clear message for the user

## Production

1. A company admin opens **Business Internet Banking → API Integration** (https://tbconline.ge/business/).
2. Creates the integration: picks a name, an active Internet Banking user to link, and the permissions (*View transaction history and statements* and/or *Initiate transactions*).
3. Agrees to the terms and confirms with SMS. The `client_id` and `client_secret` are shown.
4. Store them right away in a secret manager. Only the linked user can view and copy them later.
5. Switch `TBC_BIS_BASE_URL` to `https://api.tbcbank.ge` and use the production credentials.

Before go-live:
- [ ] No sandbox values (IBANs, IDs, credentials) left in production config
- [ ] The linked user has the matching action permissions in Internet Banking
- [ ] Monitoring alerts on 401/403/5xx rates, with `traceId` captured
- [ ] Secrets can be rotated without a redeploy
