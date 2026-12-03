---
name: tbc-exchange-rates
description: >-
  Guides integrations with the TBC Bank Exchange Rates API: TBC commercial
  buy/sell rates for Georgian Lari (GEL), official National Bank of Georgia
  (NBG) rates including historical dates, and amount conversion with commercial
  or official rates. Covers the apikey header, test and production base URLs,
  response shapes, problem-JSON errors, server-side caching, and showing prices
  in multiple currencies. Use when building, reviewing, or debugging code that
  fetches GEL exchange rates or converts amounts with TBC Bank.
---

# TBC Bank – Exchange Rates

Read-only API for **TBC commercial** buy/sell rates and **official NBG** rates against GEL, plus amount conversion.

Documentation index: https://developers.tbcbank.ge/llms.txt. Main pages (add `.md` for Markdown):
- https://developers.tbcbank.ge/docs/exchangerates-overview.md
- https://developers.tbcbank.ge/reference/exchangerates-api-overview.md

## Environments

| Environment | Base URL |
| --- | --- |
| Test | `https://test-api.tbcbank.ge/v1/exchange-rates` |
| Production | `https://api.tbcbank.ge/v1/exchange-rates` |

## Authentication

Every request needs an **`apikey` HTTP header** with your developer app Key from https://developers.tbcbank.ge (create a developer account, then create an app and add the Exchange Rates product). There's no OAuth token.

The docs label the authorization type "None", but the `apikey` **is still a credential**. Keep it on the server.

## Endpoints

| Purpose | Method + path | Query parameters |
| --- | --- | --- |
| Commercial rates list | `GET /commercial` | `currency` (optional, comma-separated ISO codes, for example `USD,EUR`) |
| Convert with commercial rates | `GET /commercial/convert` | `amount`, `from`, `to` (all required) |
| Official NBG rates list | `GET /nbg` | `currency` (optional), `date` (optional, `YYYY-MM-DD`) |
| Convert with official rates | `GET /nbg/convert` | `amount`, `from`, `to` (all required) |

Full request and response details: [references/api.md](references/api.md).

## Critical rules

1. **Server-side only.** Never put the `apikey` in front-end JavaScript, mobile apps, or public repos. If the browser needs rates, expose them through your own backend endpoint.
2. **No hardcoded keys.** Read the key from an env var or secret manager (for example `TBC_EXCHANGE_RATES_API_KEY`) and the base URL from config (`TBC_EXCHANGE_RATES_BASE_URL`). The API docs show sample key values in their code samples. **Never copy those values.** Always use a `<YOUR_API_KEY>` placeholder.
3. **Cache.** Rates don't change on every request. Cache commercial rates for a short TTL (for example 1–5 minutes). Cache NBG rates per `date`; historical dates never change, so cache them indefinitely. Retry `5xx` with backoff, and fall back to the last cached value with its timestamp shown.
4. **Validate input.** Send uppercase 3-letter ISO 4217 codes and a positive `amount`. An invalid currency returns HTTP **500** ("Invalid currency code"), so validate before calling.
5. **Use decimals and label the rate.** Use decimal types for money. Show which rate was used (TBC commercial buy/sell or NBG official) and when it was fetched.
6. **Don't guess.** If a field isn't listed here, fetch the docs page.

## Choosing the right rate

| Use case | Endpoint |
| --- | --- |
| Show a shop's prices in USD/EUR the way TBC would convert them | `/commercial/convert` or `/commercial` (`buy`/`sell`) |
| Accounting, tax, or reporting at the official rate | `/nbg` (with `date` for historical) |
| Convert at the official rate | `/nbg/convert` |

With commercial rates, `buy` is the rate at which **the bank buys** the foreign currency (the customer sells it) and `sell` is the rate at which **the bank sells** it (the customer buys it).
