---
name: bis-scaffold-client
description: Scaffold a TBC Bank BIS API client (OAuth token caching, accounts and/or transfers endpoints, problem+json errors) in this project's language
argument-hint: "[language/framework] [accounts|transfers|both]"
---

Scaffold a production-quality client for TBC Bank Business Integration Services in this repository.

User input: {{ARGS}}

Steps:

1. Load the `tbc-bis-integration`, `tbc-bis-authentication` and `tbc-bis-errors` skills. Also load `tbc-bis-accounts` and/or `tbc-bis-transfers` depending on the requested services (default: accounts only).
2. Detect the project's language, framework, HTTP library, DI/config conventions and test framework from the existing code. If none is evident, ask the user.
3. Create, following the repo's conventions:
   - configuration bound to `TBC_BIS_BASE_URL` (default `https://test-api.tbcbank.ge`), `TBC_BIS_CLIENT_ID`, `TBC_BIS_CLIENT_SECRET`, scopes;
   - a token provider with in-memory caching (refresh 60 s before expiry), single-flight refresh, one retry on 401;
   - typed request/response models exactly matching the skills (nullable fields, decimal money, `pager` as array, tolerant of documented inconsistencies);
   - endpoint methods for the selected services, including movements pagination;
   - a typed `problem+json` exception with `traceId`;
   - unit tests with mocked HTTP for token caching, paging and error parsing.
4. Never hardcode credentials, never log secrets or tokens, and keep every default pointed at the sandbox.
5. Finish with a short summary of the files created and how to configure credentials.
