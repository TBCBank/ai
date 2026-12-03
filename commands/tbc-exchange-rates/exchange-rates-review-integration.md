---
description: Review the current project's TBC Exchange Rates usage for key exposure, caching, and correctness
argument-hint: "[path or component to review]"
---

# Review a TBC Exchange Rates integration

Review code that calls `exchange-rates` (focus on `$ARGUMENTS` if given, otherwise search for `exchange-rates/commercial`, `exchange-rates/nbg`, and `apikey`) against the `tbc-exchange-rates` skill. Report findings as a table: **Severity | File:line | Issue | Fix**.

Check:
- [ ] The `apikey` isn't hardcoded or committed, and isn't in front-end bundles, mobile apps, or client-side env vars that get exposed (for example `NEXT_PUBLIC_*` or `VITE_*`)
- [ ] The base URL is configurable, with separate test and production values
- [ ] Responses are cached, with no TBC call per page view or per product render
- [ ] The commercial list is read as `commercialRatesList` (with a fallback to `commercialRates`), and `/nbg` is parsed as an array
- [ ] `buy` and `sell` are used correctly for the direction of conversion
- [ ] Currency codes are validated (an invalid code returns 500), and `date` is sent as `YYYY-MM-DD`
- [ ] Amounts use decimal types and are rounded only for display
- [ ] Errors surface `status` and `systemCode`, there's a stale-cache fallback, and logs contain no key

Finish with the three most important fixes. Don't print secret values you find. Show only the file and line, and recommend rotating them.
