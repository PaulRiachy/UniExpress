# Phase 8 — Home, campus stores and product browsing

Repository paths now use `frontend/` and `backend/`. Run Expo commands from `frontend/` and backend test commands from the repository root. Test results below record the original phase.

Implemented 2026-11-17 for the current PocketBase dataset. **Final acceptance is pending Expo Go testing and resolution of populated product options if those are required. Phase 9 has not started.** No commit was created.

## Functionality

- Home opens with the signed-in user's first name and a compact **Balance** on the right. Today's break schedule appears above store-name search, category filters and tappable store cards.
- Search trims outer whitespace, matches case-insensitively, combines with category selection and provides a labelled clear action and empty results state. All returns to the complete active catalog.
- Closed stores stay browsable, display Closed and explain that ordering is unavailable. Cards include optional logo/fallback, backend category/description and preparation minutes.
- Existing `Store` and `ProductDetails` stack routes receive only `storeId`/`productId`. They fetch current backend records. Authentication gating and the navigator hierarchy are unchanged.
- Store products are sorted/grouped by category with category headers as `FlatList` items. Out-of-stock products remain visible. Product details include image/fallback, description, store, base price, availability, quantity and an estimated item total. Cart controls are disabled; there are no fake cart updates.
- Store and Product Details load on focus and offer a retry after an error. Home and Orders provide regular refresh controls. Wallet and Saved Locations show their reload actions only during error recovery.
- Missing or broken product images show a picture placeholder. Home uses the bundled store photos when a store logo is missing or fails to load. Responses after screen blur/unmount are ignored.
- The catalog and Home summary use the shared light and dark theme colors.

## Files created

| Location | Files |
|---|---|
| Services | `frontend/src/services/catalogService.js`, `frontend/src/services/walletService.js` |
| Shared UI | `frontend/src/components/common/CatalogFeedback.jsx`, `CatalogImage.jsx`, `FilterChips.jsx` |
| Store/product UI | `frontend/src/components/stores/StoreCard.jsx`, `OpenClosedBadge.jsx`; `frontend/src/components/products/ProductCard.jsx`, `QuantitySelector.jsx` |
| Hook/utilities | `frontend/src/hooks/useStoreStatus.js`; `frontend/src/utils/campusTime.js`, `catalog.js`, `formatters.js` |
| Verification | `backend/tests/verify-phase8.cjs`, this report |

## Files modified

- `frontend/src/screens/home/HomeScreen.jsx`
- `frontend/src/screens/store/StoreScreen.jsx`
- `frontend/src/screens/store/ProductDetailsScreen.jsx`
- `frontend/src/services/deliveryService.js` — added read-only delivery-slot retrieval; existing locations/building functions preserved.
- `docs/DEVELOPMENT_PLAN.md` — implementation, results, limitations and pending acceptance.

No dependency, schema, seed, auth, navigation or theme changes. `ARCHITECTURE.md` and `TECH_STACK.md` did not need updates because the implementation follows their existing layout, documented hook and approved stack.

## Actual schema and queries

Read the required three project documents, `AGENTS.md`, original five-page PDF, migrations, seed files and existing code before editing. Inspected the seven relevant local collections through a **read-only SQLite connection**, without reading user records or wallet identities. The actual fields/rules agree with the Phase 6 migrations.

| Collection | Read behavior |
|---|---|
| `stores` | `is_active = true`, sort `name,id`; reverse-expand `store_hours_via_store`. Detail fetches by ID and rejects inactive stores. |
| `store_hours` | Included with stores in one request, avoiding per-card queries. The standalone service filters by store ID and active parent; sorts `weekday,id`. |
| `product_categories` | Filter selected store and active parent; sort `sort_order,name,id`. There is **no category `is_active` field**. |
| `products` | Filter selected store, active product and active parent; expand `category`; sort `category.sort_order,name,id`. No stock filter. There is **no product `sort_order` field**. Detail expands `category,store,store.store_hours_via_store` and rejects inactive product/parent. |
| `wallets` | Signed-in user only, explicit owner filter and limited `id,user,balance_cents` fields; one result. Service accepts no arbitrary user ID, verifies returned owner/cents and rejects responses after session identity changes. |
| `delivery_slots` | Active only, sort `start_time,sort_order,id`. No fabricated slot times or dates. |
| `pricing_rules` | Inspected the existing active integer-cent policy. Not queried by Phase 8 because no printing, fee calculation or paid product options are implemented. |

Catalog/hours/category/product/slot list and view rules are public; their writes are locked. Wallet list/view rules require `user = @request.auth.id`; all client wallet writes stay locked. Pricing reads require active records and writes are locked. No rules were changed. The existing suite revalidated anonymous/owner/unrelated-user access and authoritative write denials.

Home performs one store request including daily hours, one wallet request and one slot request per focus/refresh. Summary reads resolve independently. Store loads the store, categories, and products on focus or after an error retry. Product Details uses one expanded product request each time it loads. Search, categories, quantity and clock changes make no network requests. There is no shared backend-data cache that could retain private balances across users.

## Campus opening hours

- `Intl.DateTimeFormat` explicitly uses `Asia/Beirut`; device timezone is irrelevant. Its timezone database supplies winter/summer offsets.
- `weekday` is Sunday=0 through Saturday=6. Parse validated `HH:mm` times into minutes; use the campus weekday's record and `opens <= current time < closes`.
- Inactive stores, explicit closed days, missing hours and invalid/non-increasing windows display Closed. The demo Cafeteria shows **Open 24 hours** on all seven days after the testing migration. The other demo stores use 08:00–17:00 Monday–Friday with closed weekends.
- `useStoreStatus` refreshes the clock on screen focus, app foreground and every 15 seconds while active; it clears the interval and AppState subscription on blur/unmount. All cards on a screen share one clock.
- A daily window of `00:00–24:00` covers the entire Beirut calendar day. Both catalog status and trusted checkout recognize the closing boundary.

## Store banners

The opened store screen displays the full banner photo above the store name, category, status and description. Hours and preparation time appear beneath the description. The same four JPEGs ship in `frontend/assets/store-banners/` and fill the Home card thumbnails. Store descriptions come from PocketBase and describe the offerings in each demo store. [Pexels License](https://www.pexels.com/license/)

| Store | Original photo |
| --- | --- |
| Cafeteria | [Modern cafeteria salad bar](https://www.pexels.com/photo/buffet-salad-bar-in-modern-cafeteria-setting-36627080/) |
| Coffee Corner | [Espresso machine on a cafe counter](https://www.pexels.com/photo/modern-coffee-shop-interior-with-espresso-machine-37697621/) |
| Bookstore & Stationery | [Pastel school supplies](https://www.pexels.com/photo/pastel-colored-school-supplies-6192763/) |
| Printing Office | [Printer and paper in an office](https://www.pexels.com/photo/modern-printer-with-paper-in-office-4792283/) |

## Products, quantities and options

- The database contains 25 products: 8 cafeteria, 8 coffee and 9 stationery, with Ruler out of stock. Printing Office has a category but no products, as documented for the later simulated printing form. The empty store is intentional.
- The original seed leaves the optional `logo` and `image` URL fields blank. A later migration adds representative catalog photos through [the photo manifest](../backend/seed/product-photos.json).
- Product details place the large photo first and the description between the opening-hours message and the unit price. The unit price sits beside the light gray quantity stepper, and the estimate uses pale blue. The catalog and cart show smaller versions of the same photos.
- All 25 demo products have short descriptions. The two notebooks are listed as **Classic Notebook** and **Spiral Notebook**. The product IDs, prices and stock are preserved.
- Catalog photo verification passed for all 25 HTTPS links. The migration preserved a custom image and renamed product in a disposable database. The app's configured PocketBase endpoint returned all 25 photo URLs after the local migration. The Android and iOS exports and Phase 8–11 checks passed. The visual phone check is pending.
- Quantity is a local integer bounded to **1–99**; the decrement/increment controls disable at the limits. Out-of-stock products and unknown option/price configurations disable quantity editing. Closed-store browsing still permits preview estimates; purchase actions remain disabled everywhere.
- Currency formatting and `price_cents * quantity` use integer cents; totals are labelled estimates. No fees, wallet deductions, order writes or final prices are calculated here.
- Every seeded `options_json` is `[]`, so the product screen omits the options section. Missing options are handled the same way. Nonempty unconfigured options display an unavailable state and suppress estimates.
- **Remaining data-contract requirement:** There is no populated size/extra structure to implement or verify. Selection and option pricing are not claimed complete. Agree and version that structure/sample data before adding populated option support; no schema/seed correction was made silently.

## Home campus summary

- The 2026-11-26 Home layout update puts the read-only balance in a compact card beside the greeting. The label and amount are centered, and the card fits the displayed text within the space available. A zero balance displays `$0.00`, and a missing wallet displays “Not set up”.
- The schedule shows today's Beirut date and remaining class-break count. Each break stops counting at its start time. The shared Home clock refreshes the date and schedule at Beirut midnight.
- Below the count, Home shows the next delivery window across all currently open stores. It uses checkout's eligibility rules. Current time plus prep time must be at or before the start, and the full break must fit inside store hours on the delivery date. If the earliest eligible break is after today, Home shows its date. If no store can fulfill a slot, Home says “No delivery slots available.”
- Loading, empty and error states appear in the summary. Balance and slot errors offer a retry while stores remain browsable.
- Login calls the PocketBase health service and aborts its request when the screen loses focus. The bottom status can be tapped to check again. Home reports catalog failures through its existing loading and retry states.

## Automated checks executed

The Home layout update passed the Phase 8 suite, including break start, the final break, Beirut midnight, chronological order and invalid slot filtering. Mocked component checks verified the balance text, date, count, next break time, loading, empty state and retry in both themes. Android and iOS Expo exports passed. The on-device layout check is pending.

| Check | Result |
|---|---|
| `node backend/tests/verify-phase8.cjs` | Passed: real services against disposable PocketBase; four stores, 25 products, all six catalog methods, reverse/nested relation expansion, inactive filtering, stock visibility, fresh prices, empty/missing records, wallet missing/zero/funded/account-switch isolation, denied writes, active slots and health. Also deterministic winter/summer/open/close/weekend/day-rollover time checks; UTC/Los Angeles/Tokyo host zones; combined filtering, grouping, cents, quantities and option safeguards. Network failure/recovery and actual disposable server stop/restart recover across catalog/wallet/slots/health. 12 fixture/API status assertions plus service/logic assertions. |
| `node backend/tests/verify-service-errors.cjs` | Passed: existing service errors and registration field-validation regressions. |
| `node backend/tests/verify-phase6.cjs` | Passed: 234 API assertions plus auth registration/login/profile/location CRUD/logout/session reset, ownership, protected writes, migration preservation and service recovery. |
| `npx.cmd expo export --platform android --platform ios --output-dir .expo/phase8-export` | Passed: both native bundles compiled. Output stays under gitignored `.expo/`. |
| `npx.cmd expo install --check` | Passed online: dependencies up to date. Earlier restricted-network attempt failed; offline fallback passed with Expo's reliability warning, then the online check succeeded. |
| Cached Expo Doctor CLI (`node …/expo-doctor/bin/expo-doctor.js`) | Passed online: **20/20**. The initial restricted `npx.cmd --no-install expo-doctor` attempt failed reaching npm; the already cached CLI succeeded with network access. |
| Babel parser over every `frontend/src/**/*.js` | Passed. |
| `git diff --check`; source SDK-boundary review | Passed. SDK collection/auth calls remain in services; only the existing singleton is instantiated. |

PowerShell blocks `npx.ps1` under its execution policy, so checks used `npx.cmd`; no execution policy was changed. Node emits its existing module-type warning when importing application ES modules from CommonJS tests. No package/module configuration was changed to suppress it.

The new integration test uses only Node built-ins, the installed SDK through services and the existing PocketBase executable. Credentials are generated per run and never printed. The disposable database is removed after stopping its server. The developer's PocketBase data was not modified.

## Expo Go manual acceptance — not performed

1. Start the existing LAN PocketBase and `npx.cmd expo start`; sign in on the physical phone. Confirm all four backend store names, categories/descriptions/prep times, vibrant theme, readable accents, safe areas and small-screen/card/banner layouts.
2. Type mixed-case names with outer spaces; combine search with each category and All; clear search; check empty matches and keyboard focus during typing. Verify comfortable touch targets and horizontal chip scrolling.
3. Browse each store and product; check ID correctness, back behavior, tabs, product grouping, image/fallback, descriptions/currency and Ruler's unavailable state. Printing Office should show the intentional empty state.
4. Check quantities at 1 and 99 and changing estimates. No add action may change the cart. Confirm the no-options state; populated options cannot be accepted until their contract is defined.
5. Confirm Open/Closed in Beirut time while the phone uses another timezone. Background/resume around opening/closing and slot boundaries; check visible status updates and that leaving screens stops their clocks.
6. Check the balance beside the greeting with missing, zero and funded wallets. Confirm today's Beirut date and that the count drops when a break starts. Compare the next delivery with checkout for an open store. After today's last break, check that Home shows the next eligible date if available. Check both themes and large text sizes.
7. Check the small PocketBase status on Login, then exercise store, product and campus summary retries on Home after restoring the connection. Refresh after an admin edits synthetic catalog data.
8. Recheck login, registration, logout, protected navigation, profile editing, saved-location CRUD, field-specific validation and the department dropdown. Automated service regressions passed; the physical UI has not been exercised.

Next checkpoint: complete this Phase 8 device walkthrough and agree populated option data if needed. Do not begin Phase 9 automatically.
