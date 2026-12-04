---
description: Explain a TBC Bank BIS error (code, title, or problem+json body) and show how to handle it
argument-hint: "[error code | title | problem+json]"
---

# Explain a TBC BIS error

Use the `tbc-business-integration-services` skill (`references/setup-and-operations.md`, section *Errors*) to explain the error in `$ARGUMENTS`:

1. Find the HTTP status, `code`, and `title`. If the user pasted a full response, read those fields from it.
2. Explain in plain language what went wrong, and whether it's an Accounts or Transfers error.
3. List the likely causes, for example a missing `AccountCurrencyCode`, a missing scope, an inactive or blocked linked Internet Banking user, a missing permission, or a duplicate `transferExternalId`.
4. Say whether retrying is safe:
   - 400/403: no retry.
   - 401: refresh the token once.
   - 5xx on GET: retry with backoff.
   - 5xx or timeout on POST: look up by external ID **before** resending.
5. Show error-handling code in the project's language that branches on `code` and logs only `status`, `code`, `title`, and `traceId`.
6. Link the source page: https://developers.tbcbank.ge/docs/bis-errors.md

**Data safety:** if the pasted error or request has real IBANs, names, tax or personal numbers, tokens, or client secrets, **don't repeat them**. Refer to them as `<IBAN>`, `<CLIENT_SECRET>`, and so on, and remind the user to rotate any secret they've shared.
