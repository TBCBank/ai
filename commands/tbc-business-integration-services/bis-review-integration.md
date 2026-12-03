---
description: Review the current project's TBC Bank BIS integration for correctness, safety, and data-protection issues
argument-hint: "[path or component to review]"
---

# Review a TBC BIS integration

Review the BIS integration code (focus on `$ARGUMENTS` if given, otherwise search the workspace for `bab/v1`, `oauth/token`, `bab_accounts`, and `bab_transfers`) against the `tbc-business-integration-services` skill. Report findings as a table: **Severity | File:line | Issue | Fix**.

Check:

**Secrets and data**
- [ ] No hardcoded `client_id`/`client_secret`, Basic header, bearer token, or IBAN in source, tests, fixtures committed to git, or config files
- [ ] Secrets come from env or a vault, with separate values for test and production
- [ ] Tokens, secrets, and full payloads (IBANs, names, tax and personal numbers) aren't logged
- [ ] BIS is never called from browser or mobile code

**Auth**
- [ ] Only the needed scopes are requested (`bab_accounts` / `bab_transfers`)
- [ ] The token is cached until about 60 s before `issued_at + expires_in`, with one refresh and retry on 401

**Accounts**
- [ ] `AccountNumber` is always sent with `AccountCurrencyCode`
- [ ] Paging handles `PageSize` ≤ 700 and stops at `total`
- [ ] `availableBalance` is used as returned, not recalculated
- [ ] Amounts use decimal types

**Transfers**
- [ ] A unique `transferExternalId` / `batchTransferExternalId` is saved **before** sending
- [ ] 207 responses handle both `succeeded`/`succeed` and `transferId`/`id`
- [ ] At most 10 single orders and 1000 batch orders per request
- [ ] Limits enforced: `description` ≤ 140, `additionalDescription` ≤ 210, 9-digit treasury code, `SHA`/`OUR` for FX
- [ ] Timeouts recover through the external-ID lookup, never a blind resend
- [ ] Status polling uses backoff and handles all terminal states

**Errors**
- [ ] Code branches on the problem+json `code` and logs `traceId`

Finish with the three most important fixes. Don't print secret values you find. Show only the file and line, and recommend rotating them.
