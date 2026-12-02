---
name: tbc-bis-authentication
description: How to authenticate to TBC Bank Business Integration Services (BIS) with OAuth 2.0 Client Credentials - token endpoint, HTTP Basic client auth, bab_accounts / bab_transfers scopes, token caching and refresh, and obtaining sandbox vs production client_id / client_secret. Use when writing or debugging BIS token code, 401 Unauthorized errors, scope problems, or credential setup for test-api.tbcbank.ge / api.tbcbank.ge.
license: MIT
metadata:
  source: https://developers.tbcbank.ge/docs/bis-authentication.md
---

# BIS Authentication (OAuth 2.0 Client Credentials)

Every BIS request needs `Authorization: Bearer <access_token>`. The token is obtained with the **Client Credentials** grant - there is no user/redirect flow.

## Token request

| | Sandbox | Production |
| --- | --- | --- |
| Endpoint | `POST https://test-api.tbcbank.ge/oauth/token` | `POST https://api.tbcbank.ge/oauth/token` |

- Client authentication: **HTTP Basic** - `Authorization: Basic base64(client_id:client_secret)`.
- Body: `Content-Type: application/x-www-form-urlencoded` with:

| Parameter | Required | Value |
| --- | --- | --- |
| `grant_type` | yes | `client_credentials` (only supported value) |
| `scope` | yes | Space-separated scopes, e.g. `bab_accounts`, `bab_transfers` or `bab_accounts bab_transfers` |

```http
POST /oauth/token HTTP/1.1
Host: test-api.tbcbank.ge
Authorization: Basic <base64(client_id:client_secret)>
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials&scope=bab_accounts%20bab_transfers
```

### Scopes

| Scope | Grants |
| --- | --- |
| `bab_accounts` | Movements, movement by ID, statements, balances |
| `bab_transfers` | Import single/batch transfers, status and external-ID lookups |

Request both (space-separated) if the app uses both APIs. Request only what is needed (least privilege).

### Token response (200)

| Field | Type | Meaning |
| --- | --- | --- |
| `access_token` | string | The bearer token |
| `token_type` | string | Always `Bearer` |
| `scope` | string | Scopes actually granted (may be fewer than requested - check it) |
| `issued_at` | integer | Unix seconds when issued |
| `expires_in` | integer | Lifetime in seconds (tokens are valid for **1 hour**) |

Token endpoint errors: `400` (missing parameter / unsupported grant type), `401` (invalid or missing client credentials).

## Implementation rules

1. **Cache** the token in memory and reuse it for all requests until `issued_at + expires_in - 60s`. Do not request a token per API call.
2. Make refresh **single-flight** (lock / shared promise) so concurrent requests don't stampede the token endpoint.
3. On a `401` from a business endpoint, refresh the token **once** and retry that request once; if it still fails, surface the error.
4. After obtaining a token, verify the returned `scope` contains what the next call needs; missing `bab_transfers` means the product/permission isn't enabled.
5. Keep sandbox and production credentials in separate configuration; switch them together with the base URL. Sandbox credentials never work in production and vice versa.
6. Store `client_id` / `client_secret` in a secret manager or environment variables (`TBC_BIS_CLIENT_ID`, `TBC_BIS_CLIENT_SECRET`). Never hardcode, commit, log or send them to the browser - BIS is server-to-server only.
7. Redact `Authorization` headers in HTTP logging.

Reference implementations: see `tbc-bis-integration/references/client-examples.md`.

## Getting credentials

### Sandbox

1. Create a developer account on <https://developers.tbcbank.ge>.
2. Create an API application (App).
3. On the app page enable the products **BIS - Accounts - Test** and/or **BIS - Transfers - Test**.
4. The app's **Key** = `client_id`, **Secret** = `client_secret` (sandbox only).

Sandbox data is predefined/mocked; only the documented request combinations return defined results (see `tbc-bis-sandbox-testing`).

### Production

Created by the business client in **TBC Business Internet Banking -> API Integration** (<https://tbconline.ge/business/>) by the company director or an authorized **admin** user:

1. Create API integration and enter a name.
2. Select and link an **active** Business Internet Banking user.
3. Select API permissions: *Viewing transaction history and account statements* and/or *Transaction initiation*.
4. Accept the API terms and confirm with SMS code.
5. Copy the **Client ID** and **Secret** into the ERP/accounting configuration.

If the admin selects another user as the integration user, only that user can view/copy the credentials. The linked user must also hold the corresponding action permission inside Internet Banking.

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| `401` from `/oauth/token` | Wrong id/secret, wrong environment, or Basic header not Base64 of `id:secret` |
| `400` from `/oauth/token` | Missing `scope`/`grant_type`, JSON body sent instead of form-urlencoded |
| `401 Unauthorized` from `/bab/v1/...` | Token missing, expired (>1 h) or from the other environment |
| `403 NOT_AUTHORIZED` (accounts) | Linked Internet Banking user lacks the permission |
| `400 USER_IS_NOT_ACTIVE` / `USER_IS_BLOCKED` / `USER_IS_DELETED` | Linked Internet Banking user status problem - fix in Internet Banking |
