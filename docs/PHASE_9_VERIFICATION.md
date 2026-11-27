# Phase 9 — Cart and simulated printing

Implemented 2026-11-25. **Development PC checks passed. Physical Expo Go acceptance is pending.** The next checkpoint is the phone walkthrough below, followed by Phase 10 checkout.

## Functionality

- On a product detail screen, choose a quantity and select **Add to Cart**. Adding the same product again merges its quantity into the existing line, up to 99 units. The app refreshes the product before an add or quantity increase to check its price, stock, options, and store availability in Beirut time.
- Successful product and print job additions open an **Added to cart** modal with the item name and quantity just added, such as “Blue Pen x5 added.” The compact buttons sit side by side and fit their labels. **Continue shopping** or **Continue ordering** stays on the current screen, and **Go to cart** opens the Cart tab.
- The four tabs remain visible while browsing stores and product details. Changing tabs preserves the Home stack, and tapping an already selected Home tab returns to the campus store list.
- The Cart tab shows a badge that counts product units and print jobs. Its `FlatList` displays each item in a rounded horizontal card with a product photo or a blue placeholder on the left. The name, price, compact quantity stepper or **Edit print job** action sit beside it. A red trash button removes an item. Users can clear the cart after confirming.
- Tap **+** or **−** for a single step on Product Details and Cart. Hold either button to repeat up to the 1–99 limits. The quantity applies on release, with one availability check for a cart increase.
- Cart row and footer buttons use a 36-point minimum height. The quantity number and cart header count use smaller type to leave more room for the items. The bottom-tab badge is 15 points high with 12-point type and expands to fit longer counts.
- The empty cart centers its message and shows a compact, blue-outlined **Browse stores** button that opens the campus store list.
- Adding from a different store opens a replacement prompt. **Cancel** keeps the current cart. **Replace cart** replaces it with the requested item or print job. If the cart changes while the confirmation is open, the user is asked to retry.
- Open **Home → Printing Office → Set up a print job** to enter a simulated document name, pages per copy, copies, color, sides, and binding. The estimate updates as those options change. From the Cart tab, **Edit print job** opens the same form with the saved values.
- Cart state lives in memory under the signed-in navigator. Signing out unmounts it, changing accounts gets a fresh provider, and a full app restart starts with an empty cart.

## Files created

| Location | Files |
| --- | --- |
| Shared cart state | `frontend/src/context/CartContext.jsx`, `frontend/src/hooks/useCart.js` |
| Cart display | `frontend/src/components/cart/CartItem.jsx`, `frontend/src/components/cart/CartTotals.jsx`, `frontend/src/components/cart/AddedToCartModal.jsx` |
| Navigation | `frontend/src/navigation/HomeStackNavigator.jsx` |
| Pricing and validation | `frontend/src/services/pricingService.js`, `frontend/src/utils/calculations.js`, `frontend/src/utils/cart.js` |
| Verification | `backend/tests/verify-phase9.cjs`, this report |

## Files modified

| Location | Change |
| --- | --- |
| `frontend/src/navigation/RootNavigator.jsx` | Scope the cart to the signed-in user. |
| `frontend/src/navigation/MainStackNavigator.jsx`, `frontend/src/navigation/MainTabNavigator.jsx` | Display the Cart badge and preserve the Home browsing stack across tab switches. |
| `frontend/src/screens/store/StoreScreen.jsx`, `frontend/src/screens/store/ProductDetailsScreen.jsx` | Open the printing form from the Printing Office and add available products to the cart. |
| `frontend/src/screens/printing/PrintingScreen.jsx`, `frontend/src/screens/checkout/CartScreen.jsx` | Replace the previews with the printing form and editable cart. |
| `frontend/src/components/common/FormScreen.jsx` | Allow numeric keyboards for page and copy fields and provide compact cart actions. |
| `frontend/src/components/common/CatalogImage.jsx`, `frontend/src/components/products/QuantitySelector.jsx` | Add the cart's image placeholder icon and compact quantity stepper. |
| `docs/ARCHITECTURE.md` | Document the Home stack inside the tabs. |
| `docs/DEVELOPMENT_PLAN.md` | Record the Phase 9 checkpoint and link this report. |

## Pricing, limits, and PocketBase

The existing PocketBase client reads the active `pricing_rules` record through `pricingService.js`. The form displays a loading or retry state when the store or pricing policy cannot be loaded. PocketBase collections, access rules, and seed data follow the existing schema, and this phase uses the current dependencies.

The estimate is **pages per copy × copies × page rate + binding fee**, in integer cents. Binding is charged once per job. Duplex uses the same per-printed-page pricing under the active policy. With the seeded rates, 10 pages × 2 copies in color with spiral binding costs an estimated **$6.50** ($5.00 for pages and $1.50 for binding).

Pages and copies must be positive whole numbers. The limit is **200 printed pages across the cart**. Editing a job replaces its previous page count when evaluating that limit. The document name is text for the simulation.

Cart prices are estimates. Existing product fixtures have no paid extras or sizes, and products with unsupported option configurations remain unavailable for adding. Checkout is disabled at this checkpoint. Final eligibility, price calculation, delivery fees, wallet operations, and order writes belong to trusted PocketBase logic in Phase 10.

## Automated checks executed

These results are from the 2026-11-25 implementation. Run the Node scripts from the repository root and Expo commands from `frontend/`.

| Check | Result |
| --- | --- |
| `node backend/tests/verify-phase9.cjs` | Passed quantity bounds, same-product merging and repricing, store and stock guards, integer-cent line totals, print input validation, duplex and binding pricing, and the 200-page cap for new and edited jobs. Uses the versioned demo seed. |
| CartProvider smoke check in Node | Passed using a mocked native alert. Cancel kept the original items, confirmation replaced them, quantity increases respected refreshed stock, and clearing emptied the provider. This check covered the handlers. |
| `node backend/tests/verify-phase8.cjs` | Passed catalog and wallet regressions, Beirut time checks, 12 fixture/API assertions, and recovery after stopping and restarting disposable PocketBase. |
| `node backend/tests/verify-phase6.cjs` | Passed 234 API assertions, including existing collection access rules, pricing visibility, and authentication and saved-location regressions. |
| `node backend/tests/verify-service-errors.cjs` | Passed service errors and registration field-validation regressions. |
| Live PocketBase check from the PC | The exact URL configured for Expo returned healthy status, the active Printing Office with its hours, and the active pricing policy. The sample color-and-spiral job estimated 650 cents. |
| `npx.cmd expo export --platform android --platform ios --output-dir .expo/phase9-export` | Both native bundles compiled. |
| Prettier and `git diff --check` | Passed for the changed source and test files. |

After the cart confirmation and spacing changes, `node backend/tests/verify-phase9.cjs`, `npx.cmd expo export --platform android --platform ios --output-dir .expo/phase9-cart-ui-export`, and `git diff --check` passed again.

After the Home stack and modal summary changes, the Phase 9 script passed again and the Android/iOS export succeeded in `.expo/phase9-home-tabs-export`. A Node check against the installed React Navigation routers verified preservation of Store and Product Details on tab switches and return to the campus list for the repeat-Home and Browse stores actions. A mocked render verified “Blue Pen x5 added” and two equal-width buttons in one row. Expo Go still needs to confirm native tab taps and the modal layout.

After the cart row redesign, `node backend/tests/verify-phase9.cjs` and the Android/iOS export to `.expo/phase9-cart-rows-export` passed. The row layout still needs a visual Expo Go check.

The hold-to-repeat update passed the Phase 9 tests and Android and iOS exports. A mocked stepper check covered single taps, repeating in both directions, quantity limits, one update on release, disabled controls and timer cleanup. Native touch behavior still needs an Expo Go check.

## Expo Go manual acceptance — pending

1. Follow the [backend connection checklist](pocketbase-setup.md#expo-go-connection-checklist), start Metro from `frontend/`, and sign in on the phone. Add tests should run while the selected store is open in Beirut time.
2. Open a store and confirm Home, Cart, Orders, and Profile remain visible. Tap Cart and then Home to resume the same store. Tap Home again to return to the campus store list. Repeat with a product detail open and check the native back button.
3. Add a product and check that the **Added to cart** modal shows its name, the quantity just added, and two side-by-side buttons. Use **Continue shopping** to stay on the product screen, then add the same item and choose **Go to cart**. Confirm that the existing line increases. Check the photo or placeholder at the left of each card and the item price and controls beside it. Use the compact stepper and red trash button, and verify that the badge and subtotal update. Confirm an out-of-stock product cannot be added.
   Hold **+** and **−** on Product Details and Cart. Confirm the count repeats within 1–99, stops on release, and updates the estimate or subtotal. Confirm a short tap changes the count by one.
4. Add from a second store. Cancel the first prompt and confirm that the original cart is intact. Try again and confirm replacement. Check that only the newly selected store's items remain.
5. Open the Printing Office form. Try blank, zero, and non-whole page or copy counts. Change color, sides, and binding, and check that the estimate follows the current policy. Confirm the keyboard and error messages are usable on the phone.
6. Using the Printing Office cart, add two jobs that total exactly 200 pages. Try adding another printed page or editing an existing job above the combined limit. Reduce an existing job and check the subtotal and page count after saving.
7. Check **Continue ordering** and **Go to cart** after adding a print job. Check native back navigation and confirm that **Edit print job** returns to the cart when saved. Confirm cart clearing, and verify an empty cart after signing out and back in and after a full app restart.

Record the device, result, and any issues after the walkthrough.
