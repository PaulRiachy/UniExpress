# Phase 11 — Delivery tracking, ratings, order history and reorder

Implemented 2026-11-26. **The automated flow and Android and iOS exports passed. Physical Expo Go acceptance is pending.**

## Functionality

- Confirm checkout to open tracking, or open a previous order from the **Orders** tab. Tracking shows the store, delivery room, scheduled break in Beirut time, demo courier, payment and original order lines.
- The demo timeline shows **Received → Preparing → On the way → Delivered**. It refreshes every three seconds on the active tracking screen. Returning to tracking or refreshing history catches the order up to the current demo stage.
- **Cancel order** appears while the saved status is Received. Cancellation still issues one refund for a paid wallet order. After delivery, tap a star to select a rating from one to five, add an optional comment and submit. The saved rating appears when the order is reopened.
- The **Orders** tab lists the signed-in account's orders newest first, with date, store, status and total. Filter by store and status together. **View order** opens the receipt and tracking details.
- **Reorder** rebuilds the cart from the original selections using the current catalog and print price policy. Same-store products merge with the current quantities. A different store requires confirmation. If any line is unavailable, has unsupported options, or exceeds a cart limit, the existing cart stays intact.

## Demo timing and ownership

PocketBase evaluates demo progression on sync using stored creation time and its own clock. An order is eligible for Preparing after 15 seconds, On the way after 21 seconds, and Delivered after 27 seconds. A sync can catch up across stages that were missed while the screen was closed. The saved delivery break remains the scheduled campus time, and the compressed demo shows when delivery was recorded. The screen stops polling on blur, unmount, cancellation or delivery.

The sync and rating routes require an authenticated campus account and check order ownership. The sync route accepts an order ID, or an empty ID to update that account's pending orders before reading history. The mobile timer requests a sync. PocketBase decides which status to save and whether cancellation or rating is allowed. Ratings use the existing unique order index. An identical retry returns the same rating, and an attempt to change it is rejected.

Reorder checks the current product, active store, opening hours, stock, options and prices. Printing estimates use the saved job specification with the current pricing policy. Cart Context checks the whole batch before applying it. Checkout revalidates availability, totals and delivery choices.

## Files

| Location | Change |
| --- | --- |
| `backend/pb_hooks/orderActions.pb.js`, `orderActions.js` | Add owner-checked delivery sync and rating routes. |
| `backend/pb_hooks/request.js`, `checkout.js` | Share order ownership lookup with the existing cancellation flow. |
| `frontend/src/screens/orders/OrderHistoryScreen.jsx`, `OrderTrackingScreen.jsx` | Add filters, order details, receipt, timeline and reorder entry point. |
| `frontend/src/components/orders/OrderRating.jsx` | Collect stars and an optional comment, and display the saved rating. |
| `frontend/src/services/orderService.js` | Read orders, line snapshots and ratings and call the authorized routes. |
| `frontend/src/context/CartContext.jsx`, `frontend/src/utils/reorder.js` | Validate and apply reorders as one cart update. |
| `frontend/src/utils/orders.js`, `formatters.js` | Provide status labels, history filters and Beirut date/time formatting. |
| `backend/tests/verify-phase11.cjs` | Verify the Phase 11 flow using a disposable PocketBase database. |
| `docs/ARCHITECTURE.md`, `docs/DEVELOPMENT_PLAN.md`, `docs/pocketbase-setup.md`, `backend/README.md` | Record demo timing, ownership, setup and the next checkpoint. |

## Verification

| Check | Result |
| --- | --- |
| `node backend/tests/verify-phase11.cjs` | Passed 30 direct HTTP checks plus SDK/pure-function assertions. Exercised all four timed stages, owner isolation, locked direct writes, rating restrictions and retries, history filters, live repricing, and reorder availability and option checks. |
| `node backend/tests/verify-phase10.cjs` and `node backend/tests/verify-phase9.cjs` | Passed checkout, wallet/refund and cart/printing regression checks. |
| Mocked component smoke check | Tracking cleared its timer, ignored a late response, and skipped polling while blurred or delivered. Cart Context kept the original cart on a stock failure, quantity overflow or a declined store replacement. |
| `npx.cmd expo export --platform android --platform ios --output-dir .expo/phase11-export` | Exported both bundles from `frontend/`. |
| Local PocketBase at Expo's configured Wi-Fi URL | Restarted the exact Wi-Fi listener with the existing database. The PC received HTTP 200 for health and HTTP 401 for unauthenticated sync, rating and checkout requests. |

## Expo Go acceptance

ADB listed no attached devices. Phone reachability and the walkthrough below remain pending.

1. Check the exact PocketBase URL from the phone and reload Expo Go. Follow the [Wi-Fi connection checklist](pocketbase-setup.md#expo-go-connection-checklist).
2. During an open store's Beirut hours, place an order and watch all four stages. Switch screens and return. Confirm the timeline catches up and the courier, room and class break match the receipt.
3. Confirm cancellation is present in Received and disappears after Preparing. On a separate received wallet order, cancel before progression and confirm the wallet has one refund.
4. Tap the fourth star on a delivered order and check that four stars fill. Change the selection, add an optional comment and submit. Reopen the order and check the saved score. Try filtering by both store and status.
5. Reorder a product order and a print job. Check the current prices in the cart. With items from another store in the cart, cancel the replacement prompt and confirm those items remain.

Complete the phone walkthrough before moving to Phase 12.
