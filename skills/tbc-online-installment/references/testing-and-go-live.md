# Online Installment – testing, errors, and going live

Sources:
- https://developers.tbcbank.ge/docs/installment-overview.md
- https://developers.tbcbank.ge/docs/installment-registering-merchant-account.md
- https://developers.tbcbank.ge/docs/installment-getting-merchant-credentials.md
- https://developers.tbcbank.ge/docs/installment-testing-with-postman.md
- https://developers.tbcbank.ge/docs/installment-go-live.md
- https://developers.tbcbank.ge/docs/error-code-description.md

## Steps

1. Register as a merchant through the registration form on https://tbcganvadeba.ge. A TBC representative follows up.
2. Create a developer account and app on https://developers.tbcbank.ge to get the API Key and Secret.
3. Get the **test** `merchantKey` and `campaignId` from the docs page *Test merchantKey and campaignId* (installment-getting-merchant-credentials). These work **only in the test environment**. Keep them in local or CI config, **not in source code**.
4. Integrate and test against `https://test-api.tbcbank.ge`. TBC offers a Postman collection: download it from the developer portal (see the testing page) and enter your own credentials in the Postman *environment*. Never commit that environment file.
5. After testing, TBC asks for one **completed** and one **cancelled** test `sessionId`, sent to the installment team email given on the testing page.
6. Go live: ask the installment team (contact on the Go LIVE page) for the **production** `merchantKey` and `campaignId`. TBC also asks for the company logo, company email, and the final handover method.

## Error format

Errors come back as problem JSON: `type`, `title`, `status`, `detail`, `systemCode`, `code`. Log `status` and `systemCode`, and give `systemCode` to TBC support. Some endpoints use a different error shape (`code`, `userMessage`, `systemMessage`, `info`), so parse both.

## Known errors

| HTTP | Message | Cause / fix |
| --- | --- | --- |
| 400 | FullPriceInCoins is missing | `priceTotal` wasn't sent |
| 400 | FullPriceInCoins is invalid. Value must be greater than zero. | `priceTotal` ≤ 0 |
| 400 | Product(s) was not specified | `products` empty or missing |
| 400 | Product price is missing | A product has no `price` |
| 400 | Product quantity is missing / invalid (must be 1 or more) | Fix `quantity` |
| 400 | Product price and full prices does not match. | `priceTotal` ≠ Σ(price × quantity). Check rounding |
| 400 | Invalid SynchronizationRequestId parameter value | Wrong ID passed to sync |
| 401 | Active installment with sessionId not exists | Wrong, expired, or already final `sessionId` |
| 401 | Cannot confirm installment. Expired confirmation date. | Confirmed too late. Check status 10/3 |
| 401 | (token) | Token expired or invalid. Refresh and retry once |
| 404 | Merchant was not found | Wrong `merchantKey` for this environment |
| 404 | Merchant is deactivated | Contact TBC |

## Test checklist

- [ ] Create → redirect → customer completes → status 5 → confirm → status 8/9
- [ ] Create → cancel → status 7
- [ ] Rounding: several products with 2-decimal prices add up exactly to `priceTotal`
- [ ] Token expiry: a forced 401 refreshes once and retries
- [ ] Status-changes worker: idempotent save, sync only after commit
- [ ] QR flow: `qrCode` shows as a scannable image
- [ ] No `merchantKey`, secret, or token in front-end bundles, logs, or git history
