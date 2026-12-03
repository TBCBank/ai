# Security policy

## Reporting a vulnerability

**Don't open a public GitHub issue for security problems.** Report them privately with GitHub's **"Report a vulnerability"** button (Security → Advisories) in this repository, or through the contact channels on https://developers.tbcbank.ge.

Include the affected file or plugin, steps to reproduce, and the impact. Don't include real credentials or customer data in your report.

## If you exposed a credential

If you committed or pasted a TBC API key, client secret, token, or merchant key anywhere, including an AI chat:

1. **Rotate it right away:** in the developer portal app (test) or in Business Internet Banking → API Integration (production BIS).
2. Remove it from git history. Deleting it in a new commit isn't enough.
3. Check the API activity for misuse.

## Content rules for this repository

This repository is public and meant for external developers. Contributions **must not** contain:

- API keys, client IDs or secrets, Basic auth headers, bearer tokens, merchant keys, certificates, or private keys. This includes sample values copied from the public docs
- IBANs or account numbers, tax or personal numbers, names, session IDs, or any other customer or bank data
- Internal host names, IP addresses, internal URLs, e-mail addresses, or internal documents

Use placeholders such as `<CLIENT_SECRET>`, `<IBAN>`, and `<uuid>`. `node scripts/validate.mjs` enforces these rules in CI.
