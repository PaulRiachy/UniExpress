# Phase 10 — Checkout, delivery slots and demo wallet

Implemented 2026-11-26. **Disposable PocketBase tests and Android and iOS exports passed. Physical Expo Go acceptance is pending.**

## Functionality

- Open **Cart → Checkout** to select a seeded building, enter a room number, and choose a delivery date and class break in Beirut time. Checkout offers campus today and the next six calendar dates with eligible breaks. The class-break picker disables times that have passed, fall outside the store's hours or leave too little preparation time.
- **Saved location (optional)** appears above Building when the account has a usable saved location. Choosing one fills Building and Room number. Editing either field clears the saved selection and keeps the entered address. Locations in inactive buildings are omitted. If saved locations fail to load, checkout still accepts manual entry. The order records the chosen building and room.
- Checkout shows the subtotal, delivery fee and total as estimates. Under the seeded policy the minimum subtotal is $2.00, delivery costs $0.50 up to and including $10.00, and delivery is free above $10.00.
- Checkout starts with **Cash** selected. Choose **Wallet** to pay from the wallet balance. Checkout can open the wallet and reloads the balance on return. An insufficient balance leaves the cart available for a top-up or a payment-method change.
- After PocketBase accepts the order, the cart empties and **Order placed** shows the confirmed total, payment method, room, delivery window and server status. **Cancel order** is available while the stored status is **Received**. A confirmed wallet cancellation adds one refund to the wallet ledger.
- Open **Profile → Wallet** to check the balance and the latest 20 entries. Payments show the store name, such as **Bookstore & Stationery delivery**, when the linked store is available. Demo top-ups are $5.00, $10.00 or $20.00 and can bring the balance up to $100.00.

## Trusted operations

The authenticated checkout route accepts IDs, quantities, print specifications, delivery choices, payment method and a request ID. It checks that the store is open at order placement, that the entire break fits the target store hours, and that the break starts in the future with enough preparation time. It reprices items using live products and the current pricing policy, applies the 200-page order cap and validates stock and the one-store rule. Existing product fixtures have empty option lists. The route rejects unsupported options.

PocketBase creates the order and item snapshots, deducts the wallet payment and writes its ledger entry in one transaction. Repeated checkout requests with the same account, request ID and order details return the stored order. The same ID with different details is rejected. An uncertain response keeps the cart and offers a retry with the same request data. Request keys and cart state live in memory on the phone. Top-up retries use their own request IDs. Cancellation verifies ownership and the original wallet debit before issuing a refund. Owner-only reads and locked direct writes remain enforced. [PocketBase JavaScript records guide](https://pocketbase.io/docs/js-records/)

The server stores the selected break start as a UTC timestamp alongside the Beirut delivery date. PocketBase 0.41.1's JavaScript runtime lacks `Intl`. The backend uses the verified Beirut daylight-saving transitions for 2025–2031 and rejects scheduling outside that period. The phone uses its native `Asia/Beirut` time-zone formatter for the estimate.

## Files

| Location | Change |
| --- | --- |
| `backend/pb_hooks/` | Register and implement checkout, cancellation and top-up, with request validation, campus scheduling and transaction helpers. |
| `backend/pb_migrations/1794873600_phase10_request_ids.js` | Add hidden request fields and partial unique indexes while preserving existing orders and ledger rows. |
| `frontend/src/screens/checkout/`, `frontend/src/screens/orders/OrderTrackingScreen.jsx` | Enable checkout and show the saved order, payment and received-state cancellation. |
| `frontend/src/screens/profile/WalletScreen.jsx`, `ProfileScreen.jsx` | Open the live wallet, add demo funds and show recent ledger entries. |
| `frontend/src/components/common/DropdownSelect.jsx`, `FormScreen.jsx` | Reuse existing form controls for checkout, disabled breaks and saved locations. Saved location options use record IDs and readable labels. |
| `frontend/src/context/CartContext.jsx`, `frontend/src/utils/checkout.js` | Keep safe request IDs with the in-memory cart and derive eligible dates, breaks and checkout payloads. |
| `frontend/src/services/` | Add the order service and extend pricing, wallet and error handling through the existing PocketBase client. Checkout reuses the existing delivery service. |
| `backend/tests/verify-phase10.cjs` | Exercise pinned PocketBase against an isolated database, using disposable accounts and test-only fixtures. |
| `docs/ARCHITECTURE.md`, `docs/DEVELOPMENT_PLAN.md`, `docs/pocketbase-setup.md`, `backend/README.md` | Record the trust boundaries, implementation checkpoint and updated server commands. |

## Verification

The saved-location update passed the Phase 6 ownership and location service checks, the Phase 10 checkout suite, and Android and iOS Expo exports. A mocked checkout check covered saved selection, manual edits, a failed or delayed saved-location request, unavailable buildings, dropdown compatibility and retrying with the original order details. The phone walkthrough remains pending.

| Check | Result |
| --- | --- |
| `node backend/tests/verify-phase10.cjs` | Passed 55 direct HTTP checks plus SDK and deterministic schedule assertions. Covered minimum and fee thresholds, trusted repricing, printing, invalid requests, the Cafeteria's midnight and weekend checkout, preparation cutoff, ownership, payment and cancellation retries, top-up cap, and rollback after an injected ledger failure. |
| `node backend/tests/verify-phase6.cjs`, `verify-phase8.cjs`, `verify-phase9.cjs`, `verify-service-errors.cjs` | Passed the schema, rules, auth, catalog, cart, printing and service-error regression checks. |
| `npx.cmd expo export --platform android --platform ios --output-dir .expo/phase10-export` | Exported both bundles from `frontend/`. |
| Local PocketBase 0.41.1 and exact Expo URL | Backed up the local database, applied the request-ID migration and restarted PocketBase on the PC's current Wi-Fi address. The PC received HTTP 200 from `/api/health` and HTTP 401 from all three new routes without credentials. |

## Expo Go acceptance

ADB listed no attached Android devices during this implementation. Phone reachability and the checkout walkthrough remain pending.

1. Check the exact configured URL from the phone and reload Expo Go. The Cafeteria is open 24/7 for testing. Check that checkout offers a future break when today's breaks have passed. Follow the [Wi-Fi connection checklist](pocketbase-setup.md#expo-go-connection-checklist).
2. Save a location in Profile and add at least $2.00 of products from one store. In **Checkout**, select the saved location and confirm the building and room fill in. Edit the room, then select the saved location again to restore the saved room. Also try manual entry and verify the confirmed order shows the chosen building and room. On a date with both eligible and earlier breaks, confirm the earlier ones display as unavailable and cannot be selected.
3. Select **Wallet** with insufficient funds, confirm that checkout keeps the cart, open **Wallet**, and add demo funds. Return to checkout and place the order. Confirm the cart empties and the confirmed total and **Received** status appear.
4. Cancel the received order and confirm the wallet shows one payment and one matching refund. Place a simulated cash order and check the wallet balance and ledger again.
5. Interrupt the connection during submission and retry the same checkout. Confirm one order and, for wallet payment, one debit.

Finish the physical-phone acceptance before starting Phase 11's timeline, order history, reorder and ratings.
