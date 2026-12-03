# Exchange Rates – API details

Sources:
- https://developers.tbcbank.ge/docs/exchangerates-get-commercial-rates.md
- https://developers.tbcbank.ge/docs/exchangerates-convert-with-commercial-rates.md
- https://developers.tbcbank.ge/docs/exchangerates-get-official-rates.md
- https://developers.tbcbank.ge/docs/exchangerates-convert-with-official-rates.md
- https://developers.tbcbank.ge/reference/exchangerates-get-commercial-rates-api.md
- https://developers.tbcbank.ge/docs/error-code-description.md

Base URL: `{BASE}` = `https://test-api.tbcbank.ge/v1/exchange-rates` (test) or `https://api.tbcbank.ge/v1/exchange-rates` (production).

Header on every request: `apikey: <YOUR_API_KEY>`

## GET /commercial

TBC commercial rates for GEL. If you leave out `currency`, you get every available currency.

```http
GET {BASE}/commercial?currency=USD,EUR
apikey: <YOUR_API_KEY>
```

```json
{
  "base": "GEL",
  "commercialRatesList": [
    { "currency": "EUR", "buy": 3.6180, "sell": 3.7460 },
    { "currency": "USD", "buy": 3.0800, "sell": 3.1560 }
  ]
}
```

> The guide's field table calls the list `commercialRates`, but the sample and OpenAPI schema use **`commercialRatesList`**. Read `commercialRatesList` and fall back to `commercialRates`.

## GET /commercial/convert

```http
GET {BASE}/commercial/convert?amount=10&from=USD&to=GEL
apikey: <YOUR_API_KEY>
```

```json
{ "from": "USD", "to": "GEL", "amount": 10, "value": 31.5 }
```

## GET /nbg

Official National Bank of Georgia rates. Use `date=YYYY-MM-DD` for a historical day (one guide sample shows `DD/MM/YYYY`, but the parameter table says `YYYY-MM-DD`, so use that).

```http
GET {BASE}/nbg?currency=USD,EUR&date=2026-01-15
apikey: <YOUR_API_KEY>
```

The response is a **top-level array**:

```json
[
  { "currency": "EUR", "value": 3.2515 },
  { "currency": "USD", "value": 2.9770 }
]
```

## GET /nbg/convert

Same parameters and response shape as `/commercial/convert`, but at the official rate.

## Errors

Errors come back as problem JSON:

```json
{
  "type": "https://developers.tbcbank.ge/error-reference#type-401",
  "title": "Invalid Api Key",
  "status": 401,
  "detail": "Please make sure api key is valid",
  "systemCode": "System code for problem is exchange-rates.401.001",
  "code": ""
}
```

| HTTP | Typical cause | Action |
| --- | --- | --- |
| 400 | Invalid input parameter | Fix the query. Don't retry |
| 401 | Missing or invalid `apikey`, or the product isn't enabled for the app | Check the app setup. Don't retry |
| 404 | Wrong path or base URL | Check `{BASE}` includes `/v1/exchange-rates` |
| 500 | Invalid currency code (for example `AAA`) **or** a server fault | Validate ISO codes first. Retry only for real 5xx faults |

Log `status` and `systemCode`. Never log the `apikey`.

## Reference client (Python, server-side, with caching)

```python
import os, time
from decimal import Decimal
import requests

BASE = os.environ.get("TBC_EXCHANGE_RATES_BASE_URL", "https://test-api.tbcbank.ge/v1/exchange-rates")
API_KEY = os.environ["TBC_EXCHANGE_RATES_API_KEY"]
_cache: dict[str, tuple[float, object]] = {}

def _get(path: str, params: dict, ttl: float):
    key = f"{path}?{sorted(params.items())}"
    hit = _cache.get(key)
    if hit and hit[0] > time.time():
        return hit[1]
    r = requests.get(f"{BASE}{path}", params=params, headers={"apikey": API_KEY, "Accept": "application/json"}, timeout=10)
    r.raise_for_status()
    data = r.json()
    _cache[key] = (time.time() + ttl, data)
    return data

def commercial_rates(*currencies: str) -> dict[str, dict[str, Decimal]]:
    params = {"currency": ",".join(c.upper() for c in currencies)} if currencies else {}
    body = _get("/commercial", params, ttl=120)
    rows = body.get("commercialRatesList") or body.get("commercialRates") or []
    return {r["currency"]: {"buy": Decimal(str(r["buy"])), "sell": Decimal(str(r["sell"]))} for r in rows}

def nbg_rates(date: str | None = None, *currencies: str) -> dict[str, Decimal]:
    params = {}
    if currencies: params["currency"] = ",".join(c.upper() for c in currencies)
    if date: params["date"] = date                                # YYYY-MM-DD
    rows = _get("/nbg", params, ttl=86400 if date else 600)
    return {r["currency"]: Decimal(str(r["value"])) for r in rows}
```

## Showing rates in a browser

```text
Browser ──GET /api/rates──▶ Your backend (adds apikey, caches) ──▶ TBC Exchange Rates API
```

Return only the numbers you need (currency, buy/sell/value, fetchedAt), never the key.
