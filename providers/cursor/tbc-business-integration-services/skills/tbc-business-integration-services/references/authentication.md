# BIS authentication

Source: https://developers.tbcbank.ge/docs/bis-authentication.md

BIS uses the **OAuth 2.0 Client Credentials** grant. Every BIS request needs an `Authorization: Bearer <access_token>` header.

## Token request

```http
POST {BASE_URL}/oauth/token
Authorization: Basic base64(<CLIENT_ID>:<CLIENT_SECRET>)
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials&scope=bab_accounts%20bab_transfers
```

| Body parameter | Required | Value |
| --- | --- | --- |
| `grant_type` | yes | `client_credentials` |
| `scope` | yes | `bab_accounts`, `bab_transfers`, or both (space-separated) |

| Scope | Grants |
| --- | --- |
| `bab_accounts` | Transaction history, statements, balances |
| `bab_transfers` | Transfer import, status, and lookups |

## Token response

| Field | Description |
| --- | --- |
| `access_token` | The bearer token |
| `token_type` | `Bearer` |
| `scope` | Space-separated granted scopes |
| `issued_at` | Unix timestamp in **seconds** |
| `expires_in` | Lifetime in **seconds** (usually `3600`) |

Expiry = `issued_at + expires_in`. Refresh about 60 seconds early.

## Where credentials come from

- **Sandbox:** Developer portal (https://developers.tbcbank.ge). Create an app, enable **BIS - Accounts - Test** and/or **BIS - Transfers - Test**, and use the app **Key** as `client_id` and **Secret** as `client_secret`.
- **Production:** Business Internet Banking (https://tbconline.ge/business/). An admin creates an API Integration, links an active Internet Banking user, picks the permissions (*View transaction history and statements* and/or *Initiate transactions*), and confirms with SMS. That user must also hold the matching permissions in Internet Banking.

## Secure implementation pattern

```python
# Python 3.10+ / requests – placeholders only; values come from the environment.
import os, time, requests

BASE_URL = os.environ["TBC_BIS_BASE_URL"]          # https://test-api.tbcbank.ge or https://api.tbcbank.ge
CLIENT_ID = os.environ["TBC_BIS_CLIENT_ID"]
CLIENT_SECRET = os.environ["TBC_BIS_CLIENT_SECRET"]

_token: dict | None = None

def get_token(scope: str = "bab_accounts") -> str:
    global _token
    now = time.time()
    if _token and _token["scope"] == scope and _token["exp"] - 60 > now:
        return _token["value"]
    r = requests.post(
        f"{BASE_URL}/oauth/token",
        auth=(CLIENT_ID, CLIENT_SECRET),               # HTTP Basic
        data={"grant_type": "client_credentials", "scope": scope},
        timeout=30,
    )
    r.raise_for_status()
    body = r.json()
    issued = float(body.get("issued_at") or now)
    _token = {"value": body["access_token"], "scope": scope,
              "exp": issued + float(body.get("expires_in", 3600))}
    return _token["value"]
```

```csharp
// .NET – read secrets from configuration / a vault; never inline them.
var basic = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{cfg["Tbc:ClientId"]}:{cfg["Tbc:ClientSecret"]}"));
using var req = new HttpRequestMessage(HttpMethod.Post, $"{cfg["Tbc:BaseUrl"]}/oauth/token")
{
    Content = new FormUrlEncodedContent(new Dictionary<string, string>
    {
        ["grant_type"] = "client_credentials",
        ["scope"] = "bab_accounts bab_transfers"
    })
};
req.Headers.Authorization = new AuthenticationHeaderValue("Basic", basic);
```

## Checklist

- [ ] Credentials come from env or a vault, never source code or logs
- [ ] Separate credentials per environment
- [ ] Token cached and refreshed before expiry; one retry on `401`
- [ ] The token and Basic header never appear in logs, exceptions, or telemetry
- [ ] TLS left on; certificate validation never turned off
