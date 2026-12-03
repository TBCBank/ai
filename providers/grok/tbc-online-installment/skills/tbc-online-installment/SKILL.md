---
name: tbc-online-installment
description: >-
  Guides merchant integrations with TBC Bank Online Installment (TBC
  განვადება) APIs: OAuth 2.0 client-credentials token with the
  online_installments scope, creating an online installment application and
  redirecting the customer, QR installment applications, application status
  (statusId 0–13), confirming or cancelling an application, polling merchant
  status changes and acknowledging synchronization, test merchant credentials,
  Postman testing, and go-live. Use when building, reviewing, testing, or
  debugging an e-commerce checkout that offers TBC installment loans.
---

# TBC Bank – Online Installment

Online Installment lets a merchant start a TBC Bank installment loan application from their own website or point of sale. The customer finishes the application on a TBC page, or by scanning a QR code. The merchant then confirms (or cancels) the application so the loan can be paid out.

Documentation index: https://developers.tbcbank.ge/llms.txt. To get any docs page as Markdown, add `.md` to its URL, for example https://developers.tbcbank.ge/docs/installment-overview.md.

## Environments

| Environment | Base URL |
| --- | --- |
| Test | `https://test-api.tbcbank.ge` |
| Production | `https://api.tbcbank.ge` |

Resource paths are relative to `{BASE_URL}/v1/online-installments`.

## Credentials

| Value | What it is | Where it comes from |
| --- | --- | --- |
| API Key + Secret | OAuth client credentials | Developer portal app (https://developers.tbcbank.ge) |
| `merchantKey` | Merchant ID in the installment module (required in most request bodies) | Test value: docs page *Test merchantKey and campaignId*. Production value: from TBC at go-live |
| `campaignId` | Installment campaign (optional) | Same as `merchantKey` |

Merchant registration: https://tbcganvadeba.ge (registration form). A TBC representative contacts the merchant.

## Integration routing

| Task | Endpoint | Reference |
| --- | --- | --- |
| Get access token (`scope=online_installments`) | `POST /oauth/token` | [references/authentication.md](references/authentication.md) |
| Create an application (redirect flow) | `POST /v1/online-installments/applications` | [references/applications.md](references/applications.md) |
| Create a QR application | `POST /v1/online-installments/applications/qr` | [references/applications.md](references/applications.md) |
| Confirm (merchant agrees to pay out) | `POST /v1/online-installments/applications/{sessionId}/confirm` | [references/applications.md](references/applications.md) |
| Cancel | `POST /v1/online-installments/applications/{sessionId}/cancel` | [references/applications.md](references/applications.md) |
| Status of one application | `GET /v1/online-installments/applications/{sessionId}/status` | [references/statuses.md](references/statuses.md) |
| Status changes across all applications | `GET /v1/online-installments/merchant/applications/status-changes` | [references/statuses.md](references/statuses.md) |
| Acknowledge status changes | `POST /v1/online-installments/merchant/applications/status-changes-sync` | [references/statuses.md](references/statuses.md) |
| Testing, errors, and go-live | – | [references/testing-and-go-live.md](references/testing-and-go-live.md) |

Read the relevant reference file before you write code. Reference paths are relative to this skill's directory.

## End-to-end flow

1. **Backend** gets a token (`scope=online_installments`).
2. **Backend** creates the application with `merchantKey`, `priceTotal`, `products[]`, and optional `campaignId`/`invoiceId`. The response is `201` with `{ sessionId }` and a **`Location` header**.
3. Save `sessionId` against your order, then **redirect the customer** to the `Location` URL. For QR, show the returned `qrCode` image instead.
4. Track progress: poll `/status-changes` (then acknowledge with `/status-changes-sync`), or poll `/applications/{sessionId}/status`.
5. When the status is **5 – Waiting for merchant decision**, check stock and then **confirm**, or **cancel** if you can't deliver.
6. Hand over the goods only after the status reaches **8 – Disbursed**. For status 9, check the details with the bank before shipping.

## Critical rules

1. **Server-side only.** The token, API Secret, and `merchantKey` must never reach the browser or a mobile app. The front end only gets the redirect URL or QR image.
2. **No hardcoded secrets.** Load the values from env vars or a secret manager, for example `TBC_INSTALLMENT_CLIENT_ID`, `TBC_INSTALLMENT_CLIENT_SECRET`, `TBC_INSTALLMENT_MERCHANT_KEY`, `TBC_INSTALLMENT_CAMPAIGN_ID`, and `TBC_API_BASE_URL`. Don't copy test merchant credentials into source code or this repo. Read them from the docs page into local config.
3. **Prices must add up.** `priceTotal` must equal the sum of `price × quantity` across `products`, in GEL with 2 decimals. Use decimal arithmetic.
4. **Never trust the browser return.** Decide what to do with the order from the API status, not from the customer arriving back on your site.
5. **Don't send GET with a body from the browser.** The status and status-changes endpoints are `GET` requests **with a JSON body** (`merchantKey`). Browser `fetch` and the built-in Node.js `fetch` reject that. Use a server-side client that allows it (.NET `HttpRequestMessage` with `Content`, Python `requests`, Java `HttpClient` with `.method("GET", body)`, `axios`, or Node `undici.request`).
6. **Watch for expiry.** If the status doesn't reach 2 or 11 within 24 h, the application expires. After 2 or 11, it must reach a final status within 30 days.
7. **Protect personal data.** Don't log tokens, secrets, or `merchantKey`. Treat `sessionId` as an opaque, non-public reference.
8. **Don't guess.** If something isn't covered here, fetch the matching `.md` docs page.
