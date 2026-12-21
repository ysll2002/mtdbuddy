# CIS Deductions 3.0 and Individuals Partner Income 1.0: sandbox evidence

Tested 2026-12-21 from a local server (staging database, HMRC sandbox application), through the plain year-end screens
(`app/dashboard/individual/year-end/plain/Cis.tsx`, `Partnership.tsx`), with fraud prevention headers as for every other call.
Every endpoint of both APIs returned 2xx: see `sandbox-evidence.csv`.

Found while testing and fixed before merge:
- 20:49 two 403s: the sandbox application was not yet subscribed to the APIs (owner subscribed it).
- 20:54:44 one 400 on Create or Amend Partner Income: the trade profit object needs `shareOfProfitOrLoss`,
  `adjustedProfit` and `shareOfTaxableProfit` together; the screen now asks for adjusted profit and checks all three.

Production: both APIs stay blocked by `HMRC_PRODUCTION_EOY_APIS` until HMRC adds them to the production application.
Individuals Partner Income 1.0 is not yet released in HMRC production (`api-released-in-production = false`, 2026-12-21).
