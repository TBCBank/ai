---
description: Scaffold a secure server-side TBC Exchange Rates client with caching in the project's language
argument-hint: "[language/framework, e.g. node, python, dotnet, php, java]"
---

# Scaffold a TBC Exchange Rates client

Using the `tbc-exchange-rates` skill (`references/api.md`), generate a **server-side** client for `$ARGUMENTS`. If no language is given, use the project's main language.

Requirements:
1. Read `TBC_EXCHANGE_RATES_API_KEY` and `TBC_EXCHANGE_RATES_BASE_URL` from env or config. **Never put a literal API key in code, tests, or examples.** Use `<YOUR_API_KEY>` in docs.
2. Add methods for all four endpoints: `getCommercialRates(currencies?)`, `convertCommercial(amount, from, to)`, `getOfficialRates(date?, currencies?)`, and `convertOfficial(amount, from, to)`.
3. Validate input before calling: ISO 4217 uppercase codes, `amount > 0`, and `date` as `YYYY-MM-DD`.
4. Parse responses defensively: `commercialRatesList`, falling back to `commercialRates`. `/nbg` returns a top-level array. Map amounts to decimal types.
5. Cache: commercial rates for 1–5 min, NBG for today 10 min, historical NBG dates indefinitely. Retry 5xx with backoff and fall back to stale cache with a `fetchedAt` timestamp.
6. Handle problem JSON: surface `status` and `systemCode`, and never log the `apikey` header.
7. If the project has a web front end, add a small backend route (for example `GET /api/rates`) so the browser never sees the key.
8. Add a `.env.example` with placeholder values only, and make sure `.env` is in `.gitignore`.
9. Add unit tests that use mocked HTTP responses (no live key needed).
