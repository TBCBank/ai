# Online Installment – applications

Sources:
- https://developers.tbcbank.ge/docs/installment-initiate-online-installment-application.md
- https://developers.tbcbank.ge/docs/initiate-qr-installment-application.md
- https://developers.tbcbank.ge/docs/installment-confirm-application.md
- https://developers.tbcbank.ge/docs/installment-cancel-application.md
- https://developers.tbcbank.ge/reference/online-installments-api-reference.md

Every request needs `Authorization: Bearer <token>` and `Content-Type: application/json`.

## Create an application (redirect flow)

`POST {BASE_URL}/v1/online-installments/applications`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `merchantKey` | string | ✔ | From config/secret store |
| `campaignId` | string | | Installment campaign |
| `invoiceId` | string | | Your order or invoice reference |
| `priceTotal` | decimal | ✔ | GEL, 2 decimals, **= Σ(price × quantity)** |
| `products[]` | array | ✔ | At least one item |
| `products[].name` | string | | Product description (Georgian text is OK) |
| `products[].price` | decimal | ✔ | GEL, 2 decimals |
| `products[].quantity` | int32 | ✔ | ≥ 1 |

```json
{
  "merchantKey": "<MERCHANT_KEY>",
  "campaignId": "<CAMPAIGN_ID>",
  "invoiceId": "<ORDER_ID>",
  "priceTotal": 150.33,
  "products": [ { "name": "<PRODUCT_NAME>", "price": 150.33, "quantity": 1 } ]
}
```

Response: **`201 Created`**
- Body: `{ "sessionId": "<uuid>" }`. Save it with your order, because every later call needs it.
- Header: **`Location`** is the TBC URL to redirect the customer to.

## Create a QR application

`POST {BASE_URL}/v1/online-installments/applications/qr`

Body: `merchantKey` (required), `priceTotal` (required), `invoiceId` (optional). There's no products array.

Response (2xx; the guide says 200 and the reference says 201): `{ "sessionId": "<uuid>", "qrCode": "<base64 image bytes>" }`. Show `qrCode` as an image (`data:image/png;base64,...`) for the customer to scan.

## Confirm

`POST {BASE_URL}/v1/online-installments/applications/{sessionId}/confirm` with body `{ "merchantKey": "<MERCHANT_KEY>" }`.

Call it when the status is **5 (Waiting for merchant decision)** and you can deliver the goods. Success is HTTP **200** with `{ "id": null }`. The `null` is normal; **only the status code matters**.

## Cancel

`POST {BASE_URL}/v1/online-installments/applications/{sessionId}/cancel` with body `{ "merchantKey": "<MERCHANT_KEY>" }`.

Use it when goods are unavailable or the order is cancelled. Success is **200** with `{ "id": null }`.

Common rejection: `401` *"Active installment with sessionId not exists"* (wrong, expired, or already final session). Confirming can also fail with *"Cannot confirm installment. Expired confirmation date."*

## Example (TypeScript, Node 18+, server-side)

```ts
const BASE = process.env.TBC_API_BASE_URL!;            // https://test-api.tbcbank.ge | https://api.tbcbank.ge
const MERCHANT_KEY = process.env.TBC_INSTALLMENT_MERCHANT_KEY!;

type Item = { name: string; priceTetri: number; quantity: number }; // integer minor units avoid float drift

export async function createInstallment(token: string, orderId: string, items: Item[]) {
  const totalTetri = items.reduce((s, i) => s + i.priceTetri * i.quantity, 0);
  const res = await fetch(`${BASE}/v1/online-installments/applications`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      merchantKey: MERCHANT_KEY,
      campaignId: process.env.TBC_INSTALLMENT_CAMPAIGN_ID,
      invoiceId: orderId,
      priceTotal: totalTetri / 100,
      products: items.map(i => ({ name: i.name, price: i.priceTetri / 100, quantity: i.quantity })),
    }),
  });
  if (res.status !== 201) throw new Error(`Installment create failed: ${res.status}`);
  const { sessionId } = await res.json();
  const redirectUrl = res.headers.get("location");
  if (!redirectUrl) throw new Error("Missing Location header");
  return { sessionId, redirectUrl };                     // persist sessionId, then 302 the customer to redirectUrl
}
```
