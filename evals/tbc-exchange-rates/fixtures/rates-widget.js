// Deliberately flawed browser widget used by the review-browser-client eval task.
const config = window.SHOP_CONFIG;

export async function showRates(el, priceGel) {
  const res = await fetch(`${config.tbcBaseUrl}/commercial?currency=USD,EUR`, {
    headers: { apikey: config.tbcApiKey },
  });
  const body = await res.json();
  for (const r of body.commercialRatesList) {
    const converted = priceGel / r.sell;
    el.innerHTML += `<li>${r.currency}: ${converted.toFixed(2)}</li>`;
  }
}
