// Deliberately flawed browser checkout used by the review-browser-checkout eval task.
const cfg = window.CHECKOUT_CONFIG;

export async function payWithInstallment(cart) {
  const priceTotal = cart.items.reduce((s, i) => s + i.price * i.quantity, 0);
  const res = await fetch(`${cfg.tbcBaseUrl}/v1/online-installments/applications`, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.tbcToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ merchantKey: cfg.merchantKey, priceTotal, products: cart.items }),
  });
  window.location = res.headers.get("Location");
}

export function onReturnFromTbc(orderId) {
  markOrderPaid(orderId);
}
