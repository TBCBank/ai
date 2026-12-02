# Official BIS documentation sources

The content of these plugins is derived from the **"Documentation: Business Integration Services"** section of the TBC developer portal index: <https://developers.tbcbank.ge/llms.txt>.

Every page below is available as raw Markdown (append `.md`). When a detail is uncertain or may have changed, fetch the page and prefer it over the bundled skill text.

## Guides

| Topic | URL |
| --- | --- |
| Overview | https://developers.tbcbank.ge/docs/bis-overview.md |
| Authentication | https://developers.tbcbank.ge/docs/bis-authentication.md |
| Test Environment | https://developers.tbcbank.ge/docs/bis-test-environment.md |
| Test Scenarios - Accounts | https://developers.tbcbank.ge/docs/bis-test-scenarios-accounts.md |
| Test Scenarios - Transfers | https://developers.tbcbank.ge/docs/bis-test-scenarios-transfers.md |
| Production Environment | https://developers.tbcbank.ge/docs/bis-production-environment.md |
| BIS - Accounts | https://developers.tbcbank.ge/docs/bis-accounts.md |
| Get Account Movements | https://developers.tbcbank.ge/docs/bis-get-account-movements.md |
| Get Account Movement By Id | https://developers.tbcbank.ge/docs/bis-get-account-movement-by-id.md |
| Get Account Statement | https://developers.tbcbank.ge/docs/bis-get-account-statement.md |
| Get Account Balance | https://developers.tbcbank.ge/docs/bis-get-account-balance.md |
| BIS - Transfers | https://developers.tbcbank.ge/docs/bis-transfers.md |
| Import Single Transfer | https://developers.tbcbank.ge/docs/bis-import-single-transfer.md |
| Import Batch Transfers | https://developers.tbcbank.ge/docs/bis-import-batch-transfers.md |
| Get Transfer Status | https://developers.tbcbank.ge/docs/bis-get-transfer-status.md |
| Get Single Transfer Id | https://developers.tbcbank.ge/docs/bis-get-single-transfer-id.md |
| Get Batch Transfer Id | https://developers.tbcbank.ge/docs/bis-get-batch-transfer-id.md |
| Errors | https://developers.tbcbank.ge/docs/bis-errors.md |
| SOAP -> REST mapping (Account Movements) | https://developers.tbcbank.ge/docs/bis-account-movements-soap-rest-map.md |

## API reference (each page embeds an OpenAPI 3.0.3 definition)

| API | URL |
| --- | --- |
| Accounts - overview | https://developers.tbcbank.ge/reference/bis-accounts-api-overview.md |
| Accounts - access token | https://developers.tbcbank.ge/reference/bis-accounts-get-access-token.md |
| Accounts - movements | https://developers.tbcbank.ge/reference/bis-accounts-get-account-movements.md |
| Accounts - movement by ID | https://developers.tbcbank.ge/reference/bis-accounts-get-account-movement-by-id.md |
| Accounts - statement | https://developers.tbcbank.ge/reference/bis-accounts-get-account-statement.md |
| Accounts - balance | https://developers.tbcbank.ge/reference/bis-accounts-get-account-balance.md |
| Transfers - overview | https://developers.tbcbank.ge/reference/bis-transfers-api-overview.md |
| Transfers - access token | https://developers.tbcbank.ge/reference/bis-transfers-get-access-token.md |
| Transfers - import single | https://developers.tbcbank.ge/reference/bis-transfers-import-single-transfers.md |
| Transfers - import batch | https://developers.tbcbank.ge/reference/bis-transfers-import-batch-transfer.md |
| Transfers - single status | https://developers.tbcbank.ge/reference/bis-transfers-get-single-transfer-status.md |
| Transfers - batch status | https://developers.tbcbank.ge/reference/bis-transfers-get-batch-transfer-status.md |
| Transfers - single by external ID | https://developers.tbcbank.ge/reference/bis-transfers-get-single-transfer-by-external-id.md |
| Transfers - batch by external ID | https://developers.tbcbank.ge/reference/bis-transfers-get-batch-transfer-by-external-id.md |

To generate a client from the OpenAPI definition, fetch a reference page, extract the fenced ```` ```json ```` block that starts with `"openapi"`, and merge `paths` / `components.schemas` across pages of the same API.
