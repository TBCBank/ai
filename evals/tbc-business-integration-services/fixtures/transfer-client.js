// Deliberately flawed client used by the review-transfer-client eval task.
const BASE_URL = process.env.TBC_BIS_BASE_URL;

export async function sendTransfer(token, debitIban, creditIban, amount, name) {
  const body = {
    singleTransferOrders: [{
      transferType: "TransferWithinBank",
      debitAccount: { accountNumber: debitIban, accountCurrencyCode: "GEL" },
      creditAccount: { accountNumber: creditIban, accountCurrencyCode: "GEL" },
      amount: { amount: parseFloat(amount), currency: "GEL" },
      description: "Invoice payment",
      beneficiaryName: name,
    }],
  };
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`${BASE_URL}/bab/v1/transfers/single`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(5000),
      });
      const result = await res.json();
      console.log("BIS request", JSON.stringify(body), "response", JSON.stringify(result));
      return result.succeeded[0].transferId;
    } catch (err) {
      if (err.name !== "TimeoutError") throw err;
    }
  }
}
