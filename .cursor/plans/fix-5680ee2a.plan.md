<!-- 5680ee2a-4f00-43d3-9f7e-6efae7ee67a3 0a39086e-2262-4b8f-bb71-fd3fe00615c2 -->
# Fix Payment Confirmation Flow

## Steps

1. Update `app/payment-confirmation/page.tsx` so the success page always schedules an auto-redirect to `/account`, sets the session flag, and only blocks users who truly aren’t logged in.
2. Adjust the account refresh flow in `app/account/page.tsx` to reliably read the session flag after payment, skip recreating pending payments, ensure due totals drop to `$0.00`, and keep the “I Completed the Course” button visible for every paid class so students decide when to finish.
3. Verify the payment APIs (`app/api/pay-tuition/route.ts` and any related helpers) still persist the paid status and balance deduction so those buttons appear once dues clear; tweak responses if the frontend needs extra data for the UI.

## Todos

- ensure-redirect: Force payment success page to auto-redirect and mark return flag
- reset-summary: Confirm account page clears dues/balance and shows "I Completed" buttons post-payment
- api-verification: Double-check payment API signals paid status and balance updates correctly