---
description: Review the current project's TBC Online Installment integration for correctness and safety
argument-hint: "[path or component to review]"
---

# Review an Online Installment integration

Review the installment integration (focus on `$ARGUMENTS` if given, otherwise search for `online-installments`, `online_installments`, and `merchantKey`) against the `tbc-online-installment` skill. Report findings as a table: **Severity | File:line | Issue | Fix**.

Check:

**Secrets**
- [ ] The API Key/Secret, `merchantKey`, `campaignId`, and token aren't hardcoded or committed (including Postman environment files) and never reach front-end bundles
- [ ] Test and production `merchantKey` values are kept separate

**Create**
- [ ] `priceTotal` = Σ(price × quantity), calculated with decimals or minor units
- [ ] Success is checked as `201`
- [ ] `sessionId` is saved **before** the redirect
- [ ] The redirect uses the `Location` header, not a built URL

**QR**
- [ ] `qrCode` is decoded or shown as an image

**Status tracking**
- [ ] It uses status-changes polling or per-session status checks, **not** the browser return URL
- [ ] GET-with-body calls use a client that supports a body (not browser `fetch` or Node's built-in `fetch`)
- [ ] All statusIds 0–13 are handled, and unknown IDs are logged

**Confirm/cancel**
- [ ] Confirm happens on status 5 the same day, cancel when there's no stock
- [ ] A `200` with `{"id": null}` is treated as success

**Sync**
- [ ] `status-changes-sync` is called only after changes are saved idempotently

**Shipping**
- [ ] Goods are released only at status 8 (status 9 is checked with the bank first)

**Errors and token**
- [ ] Both problem-JSON shapes are parsed
- [ ] One token refresh and retry on 401
- [ ] No tokens or keys in logs

Finish with the three most important fixes. Don't print secret values you find. Show only the file and line, and recommend rotating them.
