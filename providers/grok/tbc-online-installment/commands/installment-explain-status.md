---
description: Explain a TBC Online Installment statusId (0–13) or error message and what the merchant should do next
argument-hint: "[statusId | error message]"
---

# Explain an Online Installment status or error

Use the `tbc-online-installment` skill (`references/statuses.md` and `references/testing-and-go-live.md`) for `$ARGUMENTS`:

- **If it's a number (statusId):**
  1. Give the meaning in English, plus a short Georgian description if the user writes in Georgian.
  2. Say whether it's final (3, 4, 6, 7, 8).
  3. Say what the merchant should do: wait, **confirm** (status 5, same day), cancel, release the goods (8), or check with the bank (9).
  4. List the statuses that can come next.
- **If it's an error message:**
  1. Match it to the known errors table.
  2. Explain the cause and the fix (for example, `priceTotal` must equal Σ(price × quantity), or the `merchantKey` belongs to the other environment).
  3. Say whether retrying is safe.
- **If nothing is given:** show the full status table with the merchant action for each.

Then show a short code snippet in the project's language that maps `statusId` to an order-state transition.

**Data safety:** never repeat a real `merchantKey`, token, API secret, or customer data from the user's input. Replace them with placeholders.
