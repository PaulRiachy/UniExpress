# UniExpress — Application Architecture

**Status:** Approved-stack architecture reference — PocketBase instructor approval confirmed  
**Date:** 2026-11-04  
**Project:** UniExpress (renamed from CampusGo)  
**Sources:** Original *CampusGo – Antonine Campus Delivery Application* brief (`docs/Project_CampusGo_Campus_Delivery.pdf`), pp. 1–3; `docs/TECH_STACK.md`.  
**Purpose:** Guide incremental implementation in VS Code with Codex. **No application source code is included.**

**Instructor approval:** PocketBase has been explicitly approved for UniExpress. It is the confirmed backend for authentication, persistent application data and API operations. **No further approval of PocketBase is required before development.**

## 1. Architecture at a glance

- **Mobile:** JavaScript, React Native + Expo, functional components and Hooks, React Navigation (bottom tabs + native stacks), `FlatList` for every displayed list.
- **Backend:** PocketBase (SQLite, built-in authentication, collections, REST API), called directly with the official `pocketbase` JavaScript SDK. **No Express server.**
- **State:** Local component state for forms/UI; a small Auth Context and Cart Context for shared session/cart state; PocketBase as the source of truth for accounts, catalog, orders, wallet and saved locations.
- **Storage:** No AsyncStorage for application data. Keep cart in **memory** until checkout; retrieve committed orders and wallet records from PocketBase. Optionally persist **only an auth token** using `expo-secure-store` if that decision is approved.
- **Security:** Mobile code is untrusted. Read-only catalog calls can use ordinary SDK collection queries. A small, authenticated **PocketBase server-side checkout route** is required before accepting orders and wallet deductions; it validates and persists everything in one database transaction. This is PocketBase scripting, **not** a separate backend framework.
- **Scope:** Academic prototype; cash and wallet top-up are simulated. No real card payments, GPS, document uploads, courier application, or realtime dependency.

### Logical data flow

```text
React Native screens + reusable components
              |
       Hooks / Context
              |
   Frontend service modules
              |
        pocketbase.js (one SDK client)
              |
      PocketBase HTTP API
              |
    +-------------------------+
    | Collection APIs         | -> safe catalog/user-owned reads
    | Custom trusted routes   | -> checkout, cancellation, demo top-up
    | Access rules / hooks    | -> authorization, validation, transitions
    +-------------------------+
              |
       SQLite collections
```

The app never imports the PocketBase SDK directly into screens, hooks, components or Context files. Only the `frontend/src/services/` layer does.

## 2. Repository structure

The Expo project lives in `frontend/` and the standalone PocketBase project lives in `backend/`. Both share this Git repository. Run npm and Expo commands from `frontend/`, and PocketBase commands from `backend/`. The tree includes planned files that will be added as their phases need them.

```text
uniexpress/
├── .gitignore
├── AGENTS.md
├── frontend/
│   ├── App.jsx
│   ├── index.js
│   ├── app.json
│   ├── package.json
│   ├── package-lock.json
│   ├── .env.example
│   ├── .env.local                 # Local PocketBase URL (ignored)
│   ├── assets/                    # Expo icons and images
│   └── src/
│   │   ├── navigation/
│   │   │   ├── RootNavigator.jsx       # Authenticated vs unauthenticated flow
│   │   │   ├── AuthNavigator.jsx       # Welcome, Login, Sign Up
│   │   │   ├── MainTabNavigator.jsx    # Home, Cart, Orders, Profile tabs
│   │   │   ├── HomeStackNavigator.jsx  # CampusHome, Store, and ProductDetails inside Home
│   │   │   └── MainStackNavigator.jsx  # Tabs, Printing, Checkout, Tracking, Wallet, SavedLocations
│   │   │
│   │   ├── screens/
│   │   │   ├── auth/
│   │   │   │   ├── WelcomeScreen.jsx
│   │   │   │   ├── LoginScreen.jsx
│   │   │   │   └── SignUpScreen.jsx
│   │   │   ├── home/
│   │   │   │   └── HomeScreen.jsx
│   │   │   ├── store/
│   │   │   │   ├── StoreScreen.jsx
│   │   │   │   └── ProductDetailsScreen.jsx
│   │   │   ├── printing/
│   │   │   │   └── PrintingScreen.jsx
│   │   │   ├── checkout/
│   │   │   │   ├── CartScreen.jsx
│   │   │   │   └── CheckoutScreen.jsx
│   │   │   ├── orders/
│   │   │   │   ├── OrderTrackingScreen.jsx
│   │   │   │   └── OrderHistoryScreen.jsx
│   │   │   └── profile/
│   │   │       ├── ProfileScreen.jsx
│   │   │       ├── SavedLocationsScreen.jsx
│   │   │       └── WalletScreen.jsx
│   │   │
│   │   ├── components/
│   │   │   ├── common/                # Loading, ErrorMessage, EmptyState, form controls
│   │   │   ├── stores/                # StoreCard, OpenClosedBadge
│   │   │   ├── products/              # ProductCard, QuantitySelector
│   │   │   ├── cart/                  # CartItem, OrderTotals
│   │   │   └── orders/                # OrderCard, StatusTimeline, RatingInput
│   │   │
│   │   ├── context/
│   │   │   ├── AuthContext.jsx          # Signed-in user/auth readiness; sign-in/out actions
│   │   │   └── CartContext.jsx          # One-store, in-memory cart and printing jobs
│   │   │
│   │   ├── hooks/
│   │   │   ├── useAuth.js              # Thin AuthContext consumer
│   │   │   ├── useCart.js              # Thin CartContext consumer
│   │   │   └── useStoreStatus.js       # Opening-hours display logic
│   │   │
│   │   ├── services/
│   │   │   ├── pocketbase.js           # Sole SDK instance, URL and auth-store setup
│   │   │   ├── authService.js          # Login, registration, logout, refresh, profile
│   │   │   ├── catalogService.js       # Stores, product categories/products, hours
│   │   │   ├── deliveryService.js      # Buildings, slots, saved locations
│   │   │   ├── pricingService.js       # Fetch price policy; display-only estimates
│   │   │   ├── orderService.js         # Checkout route, order queries, cancel, rating
│   │   │   └── walletService.js        # Balance, transactions, demo top-up route
│   │   │
│   │   ├── utils/
│   │   │   ├── validation.js          # Form validation and clear messages
│   │   │   ├── formatters.js          # Currency, dates, times
│   │   │   ├── calculations.js        # Client printing estimates
│   │   │   ├── checkout.js            # Slot previews and checkout request data
│   │   │   ├── orders.js              # Delivery steps, status labels and history filters
│   │   │   └── reorder.js             # Rebuild saved selections at current prices
│   │   │
│   │   ├── constants/
│   │   │   └── categories.js           # UI-only stable category labels if needed
│   │   │
│   │   └── assets/
│   │       ├── images/                # App logo, placeholders, local artwork
│   │       └── icons/                 # Only locally owned icons if needed
│
├── backend/
│   ├── README.md
│   ├── tests/                     # Node tests with disposable PocketBase
│   ├── pocketbase.exe             # Local pinned binary (ignored)
│   ├── pb_migrations/             # Committed schema/access-rule/index migrations
│   ├── pb_hooks/                  # PocketBase JavaScript server hooks/routes
│   │   ├── checkout.pb.js         # Authenticated checkout, cancel and top-up routes
│   │   ├── checkout.js            # Order pricing, creation and cancellation
│   │   ├── orderActions.pb.js     # Authenticated demo tracking and rating routes
│   │   ├── orderActions.js        # Server-timed progression and delivered-order ratings
│   │   ├── wallet.js              # Transactional balance and ledger updates
│   │   ├── campusSchedule.js      # Beirut hours, breaks and preparation cutoff
│   │   └── request.js             # Request validation and record helpers
│   ├── seed/                      # Synthetic test data, not sensitive user data
│   │   ├── catalog.json           # >=4 stores and >=25 products
│   │   └── campus.json            # >=6 buildings and >=5 break slots
│   └── pb_data/                   # Local SQLite/files: NEVER commit
│
└── docs/
    ├── Project_CampusGo_Campus_Delivery.pdf
    ├── TECH_STACK.md
    ├── ARCHITECTURE.md
    ├── DEVELOPMENT_PLAN.md
    ├── README.md                 # Future user guide
    ├── pocketbase-setup.md       # Future pinned version/startup/migration guide
    ├── pocketbase-seed.md        # Future repeatable seed/import procedure
    └── test-checklist.md         # Future brief-derived manual tests
```

**Physical PocketBase executable:** Put the pinned Windows executable in `backend/` and use the startup commands in [PocketBase setup](pocketbase-setup.md). Its SQLite database and uploads live in `backend/pb_data/`. Git ignores both the executable and local data.

### Folder responsibilities

| Location | Responsibility / boundary |
|---|---|
| `frontend/src/screens/` | One screen per task. Display data, collect user input, invoke hooks/services, handle loading and error states. Avoid database queries, long calculations and security rules inside screens. |
| `frontend/src/components/` | Reusable, mostly presentational UI. Accept props and callbacks. No PocketBase imports. |
| `frontend/src/navigation/` | Routes, tab/stack structure, authentication gating, navigation parameters. No backend queries. |
| `frontend/src/services/` | **Only frontend access point** for PocketBase. Centralized SDK calls, query/filter construction, error mapping, custom route requests. Make future backend replacement possible by preserving service interfaces. |
| `frontend/src/context/` | Small cross-screen client state: auth and single-store cart. No replicated backend database. |
| `frontend/src/hooks/` | Reuse simple React behavior; add a hook only when behavior truly repeats. |
| `frontend/src/utils/` | Pure formatting/validation/estimate functions, with no API access or React imports. |
| `frontend/src/constants/` | Stable UI constants, not editable server price tables. |
| `frontend/assets/` and optional `frontend/src/assets/` | Images/icons bundled with Expo. Catalog media may instead come from PocketBase file URLs. |
| `backend/pb_migrations/` | Versioned schema, indexes, and per-operation access rules. |
| `backend/pb_hooks/` | Minimum necessary trusted operations. PocketBase JavaScript hook files are not Node/Express middleware. |
| `backend/seed/` | Version-controlled *synthetic* example data and import guidance. |
| `backend/tests/` | Node checks for the backend and frontend services. Run from the repository root after installing frontend dependencies. |

## 3. Navigation and required functionality

Use **React Navigation** for the auth stack and the authenticated app. The Home tab owns a native stack with `CampusHome`, `Store`, and `ProductDetails`, so the four tabs stay visible while browsing. Switching tabs preserves Home's stack. Tapping Home while it is already selected returns to `CampusHome`. Printing, checkout, tracking, wallet, and saved locations open on the main stack above the tabs. The printing route is also used to edit print jobs from Cart.

The signed-out stack starts at Login, which shows the UniExpress shopping bag logo and a short introduction above the form. Small links connect Login and Sign Up. The login footer shows PocketBase reachability and supports retry. Home refreshes catalog, wallet and slot data as part of browsing.

The app hides navigator title bars and applies the top safe-area inset once at the root. Nested screens use a shared back control in their stack layout. Screens use content headings for information such as product names, form titles and order status.

The Profile **Dark mode** switch saves the account's `dark_mode` field through the existing auth service. The app loads that value when the user signs in and supplies the matching palette through the React Navigation theme. Shared light and dark styles cover screens, tabs, inputs, dialogs and status-bar appearance. Signed-out screens and accounts with the default preference use light mode.

React Native's Appearance API applies the same selection to supported native controls. [React Native Appearance](https://reactnative.dev/docs/appearance#setcolorscheme)

The app hides navigator title bars and applies the top safe-area inset once at the root. Nested screens use a shared back control in their stack layout. Screens use content headings for information such as product names, form titles and order status.

| Original brief feature | Screen(s) | Core behavior |
|---|---|---|
| 1. Login / Sign Up | `LoginScreen`, `SignUpScreen` | University email sign-in, registration, server-side validation and a compact connection status on Login. |
| 2. Home – Campus Stores | `HomeScreen` | Four campus services, open/closed from hours, search/category filter, prep time, next valid slot, wallet balance. |
| 3. Store Menu & Product Details | `StoreScreen`, `ProductDetailsScreen` | Product categories and options, images, stock restrictions, quantities, cart badge, one-store cart constraint. |
| 4. Printing Service | `PrintingScreen` | **Simulated document name** (no upload), pages/copies, B&W/color, sides, binding, preview price; max 200 pages per job/order per validated policy. |
| 5. Cart & Checkout | `CartScreen`, `CheckoutScreen` | Edit items, estimated totals, building/room, valid break slot, wallet vs simulated cash, checkout confirmation. |
| 6. Order Tracking | `OrderTrackingScreen` | Received → Preparing → On the way → Delivered, courier/ETA placeholders, cancel only when Received, rating after delivery. |
| 7. History / Profile / Wallet | `OrderHistoryScreen`, `ProfileScreen`, `SavedLocationsScreen`, `WalletScreen` | Filter/reorder, user profile, favorite locations, wallet balance, simulated top-up, transactions. |

**Lists:** Implement all visual lists with `FlatList` (including grouped products via section headers in a `FlatList`, or a carefully justified `SectionList` only if the instructor permits). Avoid mapping collections directly into a `ScrollView` for displayed lists.

## 4. PocketBase schema (planned)

Use PocketBase's standard `id`, `created`, and `updated` fields where applicable. Define field requiredness, unique indexes, validation, relation targets, options and access rules in migrations. All amounts should use **integer cents** (USD demo currency) to avoid floating-point wallet errors. Times are campus-local; store unambiguous dates/timestamps and configure the intended timezone for schedule evaluation.

| Collection | Type | Important application fields | Relationships / notes |
|---|---|---|---|
| `users` | **Auth** | `email` (university domain), `name`, `university_id` (unique), `account_type` (student/staff), `faculty`, `phone`, `verified`, `dark_mode` | PocketBase handles password hashes and auth. The owner can save the optional display preference. Registration validation is server-enforced. |
| `stores` | Base | `name`, `category`, `description`, `logo`, `preparation_minutes`, `is_active` | Seed four named services: Cafeteria, Coffee Corner, Bookstore & Stationery, Printing Office. |
| `store_hours` | Base | `store`, `weekday`, `opens_at`, `closes_at`, `is_closed` | Many-to-one → `stores`. Closing time accepts `24:00` for end of day. The demo Cafeteria uses `00:00–24:00` every day for testing. |
| `product_categories` | Base | `store`, `name`, `sort_order` | Many-to-one → `stores`. |
| `products` | Base | `store`, `category`, `name`, `description`, `image`, `price_cents`, `in_stock`, `is_active`, `options_json` | Many-to-one → `stores` and `product_categories`; `options_json` for small fixed size/extra choices with server-validated prices. Seed at least 25. |
| `buildings` | Base | `code` (unique), `name`, `is_active` | Seed at least six. |
| `delivery_slots` | Base | `label`, `start_time`, `end_time`, `is_active`, `sort_order` | Recurring campus class-break windows; seed at least five. Date is chosen at checkout, and the backend checks cutoff vs preparation time. |
| `saved_locations` | Base | `user`, `label`, `building`, `room` | Many-to-one → `users`, `buildings`; private per owner. |
| `pricing_rules` | Base | `minimum_order_cents` (200), `free_delivery_threshold_cents` (1000), `delivery_fee_cents` (50), `bw_page_cents` (5), `color_page_cents` (25), `spiral_binding_cents` (150), `staple_fee_cents` (default 0), `duplex_policy` | Single active policy for demo. Default example values follow brief where given; unspecified extras/duplex costs must be explicitly defined before implementation. **Admin-only edits.** |
| `orders` | Base | `user`, `store`, `building`, `room`, `slot`, `delivery_date`, `payment_method`, `status`, `subtotal_cents`, `delivery_fee_cents`, `total_cents`, `courier_name`, `estimated_delivery_at`, `delivered_at`, `cancelled_at` | Many-to-one → `users`, `stores`, `buildings`, `delivery_slots`. Store final server-calculated totals and delivery snapshot, including original room. Status enum `received`, `preparing`, `on_the_way`, `delivered`, `cancelled`. |
| `order_items` | Base | `order`, `item_type`, `product` (optional), `name_snapshot`, `quantity`, `selected_options_json`, `printing_spec_json` (optional), `unit_price_cents`, `line_total_cents` | Many-to-one → `orders`; `item_type` = `product` or `printing`. Store snapshots for history/reorder; recompute current prices on reorder. Printing spec includes name, pages, copies, color, sides, binding. |
| `wallets` | Base | `user` (unique), `balance_cents` | One-to-one → `users`. Server-owned balance; no client write. Initialize at registration according to documented demo policy. |
| `wallet_transactions` | Base | `user`, `wallet`, `order` (optional), `kind`, `amount_cents`, `balance_after_cents`, `description` | Many-to-one → `users`, `wallets`, optionally `orders`; `kind` = `demo_topup`, `payment`, `refund`. Immutable, server-created. |
| `ratings` | Base | `order` (unique), `user`, `stars`, `comment` | One rating per delivered order; validate 1–5; owner-only read/create through controlled endpoint or validated rule. |

**Why separate `order_items`:** Order history must retain the original quantity, options and paid price even if the product catalog changes. A printing job shares the same single-store cart and becomes an order item belonging to the Printing Office.

### Product options

Product options are stored in `products.options_json` as `{ id, label, group, price_delta_cents }` entries. Food and drinks require one size. Medium uses the base price, Small subtracts 25 cents, and Large adds 50 cents. Food offers optional sides of chips (50 cents) and side salad (75 cents). The cart groups product lines by product ID and the chosen option IDs. Checkout accepts option IDs and loads their prices and labels from the catalog. It saves `{ id, label }` snapshots in `order_items.selected_options_json` for receipts and history. Reorder resolves those IDs against the current catalog and uses current prices. Older order lines with no saved size use the current default size on reorder.

**Default data:** Preserve at least **4 stores, 25 products, 6 buildings, 5 slots** from the academic brief. Store opening times, product prices/options, and break slots are editable data, not hard-coded screen values. Use a reproducible seed file/import process; don't commit real student records.

### Relationship summary

```text
users 1 ─── * orders 1 ─── * order_items * ─── 0..1 products
  |              |                              |
  |              +── 1 stores                    +── printing spec (alternative)
  |              +── 1 buildings
  |              +── 1 delivery_slots
  +── * saved_locations ─── 1 buildings
  +── 1 wallets 1 ─── * wallet_transactions ─── 0..1 orders
  +── * ratings ─── 1 orders (unique rating/order)

stores 1 ─── * store_hours
stores 1 ─── * product_categories 1 ─── * products
stores 1 ─── * products
pricing_rules: active trusted price/fee policy
```

**Phase 7 checkpoint (2026-11-14):** AuthContext/useAuth replace the temporary navigation bypass. Auth/profile/location SDK calls stay in services; auth is memory-only. Registration is now enabled by `backend/pb_migrations/1794614400_phase7_registration.js` using existing field validation and protected-input rules, superseding Phase 6 registration locks below. Existing owner rules and protected profile fields remain intact. See [Phase 7 verification](PHASE_7_VERIFICATION.md).

## 5. PocketBase access rules and server-side hooks

**Phase 6 implementation (2026-11-10):** The 14 collections above are implemented in `backend/pb_migrations/` for PocketBase 0.41.1, with versioned synthetic data under `backend/seed/`. Public catalog reads are selected; private records use owner filters. Registration stays locked until Phase 7; authoritative writes stay locked until trusted routes exist. `pricing_rules` includes `is_active` with a unique partial index allowing one active policy. Optional `stores.logo` and `products.image` are URL fields, left empty in the synthetic seed. Existing optional auth-avatar fields are preserved. All relations are single-select and non-cascading. See [schema policies and migration procedure](pocketbase-setup.md) for required fields, indexes, demo schedules, provisional ID validation and explicit staple/duplex/extras decisions. Cross-record business validation remains assigned to the later trusted operations below.

**Rules are an authorization layer, not a price calculator.** Define and test all five collection rules (`list`, `view`, `create`, `update`, `delete`) individually. In PocketBase **empty rule = public**, while **locked / `null` = superuser-only**. Never grant a public write rule accidentally.

| Area | Recommended access |
|---|---|
| `stores`, `store_hours`, `product_categories`, `products`, `buildings`, `delivery_slots`, active `pricing_rules` | Public or authenticated **read** (choose one consistently). Client create/update/delete locked. Return only non-sensitive fields. |
| `users` | Registration only through an approved controlled path / validated auth collection; an authenticated user can view and edit their own allowed profile fields. Protect ownership, role/privileged fields, and email/password update workflows. No public user directory. |
| `saved_locations` | Owner can list/view/create/update/delete; enforce `user = @request.auth.id` on read and owner match on create; block changing owner. |
| `orders`, `order_items` | Owner can list/view, including through `order.user`; client direct create/update/delete **locked**. Server checkout and action routes handle writes. |
| `wallets`, `wallet_transactions` | Owner can list/view only. **All writes locked**; never permit a client to submit its balance or transaction history. |
| `ratings` | Owner can read. Write through protected order action route (or equivalently strict creation validation); edit/delete locked by default. |

Treat each candidate rule as **design guidance**, not copy-paste syntax; test with anonymous, owner, and different-user tokens before committing migrations. PocketBase rules support `@request.auth.id` and request-body ownership constraints. See official [API rules documentation](https://pocketbase.io/docs/api-rules-and-filters/).

### Minimum trusted PocketBase endpoints / hooks

These can be implemented in `pb_hooks/` using PocketBase's built-in JavaScript `routerAdd(...)`, authentication middleware, server APIs and transactions. No Express dependency.

1. **`POST /api/uniexpress/checkout`** — authenticate the campus account and accept the store ID, item IDs/options/quantities or printing specifications, building, room, slot, date, payment method and request ID. Reject extra fields such as totals and account IDs. Use one database transaction to validate current catalog and pricing, check the schedule, create order and item snapshots, and debit and record wallet payments. Cash orders create no wallet entries. The unique per-user request ID and server-computed payload hash let identical retries return the existing order and reject reuse with different details.
2. **`POST /api/uniexpress/orders/{id}/cancel`** — check ownership and change a `received` order to `cancelled`. In the same transaction, verify and refund the original wallet debit where applicable. Repeating a successful cancellation returns the cancelled order without another refund.
3. **`POST /api/uniexpress/orders/{id}/rate`** — require ownership and a persisted `delivered` status. Accept 1–5 whole stars and an optional comment of up to 1,000 characters. An identical retry returns the existing rating. The unique order index and transaction enforce one rating per order.
4. **`POST /api/uniexpress/wallet/demo-topup`** — accept simulated $5, $10 or $20 increments for the authenticated wallet, capped at a $100 post-top-up balance. Update the wallet and create a ledger entry atomically. A per-user request ID makes a retry safe. Refunds return the original payment independently of the top-up cap.
5. **`POST /api/uniexpress/orders/sync-delivery`** — synchronize one owned order by ID or the signed-in user's pending orders for history. Calculate progress from the server clock and the stored creation time. Accept only the order selector. Persist eligible forward transitions and stamp demo delivery when it is recorded.

The Phase 10 migration adds hidden checkout request fields to `orders` and a hidden request ID to `wallet_transactions`. Partial unique indexes preserve records created before those fields existed. Collection rules still restrict direct reads to owners and lock direct writes. [Phase 10 verification](PHASE_10_VERIFICATION.md) records the behavior and checks.

Checkout offers campus today and the following six calendar dates with eligible breaks. The store must be open when placing the order. The entire break must fit inside that date's store hours, and the start must be in the future with at least the store's preparation lead time. PocketBase 0.41.1's JavaScript runtime lacks `Intl`. The server uses the verified Beirut daylight-saving transitions for 2025–2031 and rejects scheduling outside that supported span. Persist the selected break start as a UTC timestamp and retain the Beirut delivery date.
5. **Registration/profile validation hook** — server-side university email suffix, ID uniqueness/format and password/phone policies. Avoid trusting the login/signup screen alone.

**Simulated tracking:** The focused tracking screen calls the sync route every three seconds while an order is active. The effect clears the interval on blur, unmount or a terminal status. On a sync, the server advances eligible orders to Preparing after 15 seconds, On the way after 21 seconds and Delivered after 27 seconds. These thresholds run from order creation and model the coursework demo independently of the scheduled campus break. Tracking and history synchronize on focus and refresh, so an order that has been off-screen can catch up to the latest eligible stage. Cancellation and rating use the persisted status. Demo progress and ratings leave the wallet ledger to checkout, top-up and cancellation.

**Implementation note:** PocketBase's JavaScript hooks run in its embedded scripting environment, **not Node.js**; only use APIs supported by the pinned PocketBase release. Confirm the exact syntax for transactional writes and routes against that release before coding. Reference: [custom routes](https://pocketbase.io/docs/js-routing/), [event hooks](https://pocketbase.io/docs/js-event-hooks/).

## 6. App state, pricing and rules

| Concern | Owner of state/rule | Rationale |
|---|---|---|
| Login form, quantity selector, filters, print form, loading/errors | Screen-local `useState` / `useEffect` | UI-only; no global state needed. |
| Active auth user/session | PocketBase auth store + `AuthContext` | A single auth source; context exposes user and sign-in/out actions. |
| Current cart | `CartContext` in-memory | Shared across store, printing, cart, checkout; one store at a time; cleared on successful checkout or logout. Cart is intentionally lost on app restart unless future persistence is explicitly approved. |
| Store/product/schedule/profile/order/wallet records | PocketBase via services | Backend is source of truth. Screens fetch, show loading/error, and refresh after changes. |
| Open/closed badge; unavailable slot UX | Shared pure utilities / `useStoreStatus` | Display guidance only; server rechecks authoritative time/availability. |
| Printing/checkout preview | `calculations.js` driven by `pricingService.js` | Live estimate only; checkout route recalculates from trusted policy and data. |
| All final order totals, payment, refund, order status, eligibility | PocketBase secured endpoint/transaction | Never derived exclusively from modifiable mobile data. |

**Business rules from the brief.** The cart holds one store and requires a $2 minimum subtotal. Delivery costs $0.50 up to and including a $10 subtotal and is free above $10. Products must be in stock. Print pages and copies must be positive, with at most 200 printed pages per order. Stores must be open and class breaks must allow enough preparation time. Wallet payments require sufficient balance for the final total. The demo printing policy charges $0.05 per B&W page, $0.25 per color page and $1.50 for spiral binding. Stapling and duplex carry no surcharge.

## 7. Example request flows

### Login / read catalog

1. Login form calls `authService.login(email, password)`; service uses the shared PocketBase SDK.
2. SDK stores current session in memory and `AuthContext` updates; `RootNavigator` switches from auth stack to app tabs.
3. `HomeScreen` loads stores with their hours, active delivery slots and the signed-in user's wallet balance through services. Home and checkout share `getDeliveryDates`. Home compares the schedules of currently open stores and shows the earliest eligible break, including its date when it falls after today.
4. Services return plain record objects/errors to screens; screens render `FlatList` and loading/empty/error states. Logout clears both auth state and in-memory cart.

### Add product / printing job / checkout

1. Store/printing screen validates input and calls `CartContext.addItem()`. If a new item belongs to a different store, request confirmation to **clear the previous cart before adding**.
2. Checkout loads the active store, buildings, slots, price policy and wallet balance. It reads the current user's saved locations independently through `deliveryService`. Choosing an eligible saved location fills the editable building and room fields. The user chooses an eligible class break and payment method and sees the estimated subtotal, delivery fee and total.
3. `orderService.checkout()` sends the selected details and cart specifications through the centralized SDK. The in-memory cart reuses the request ID for the same payload and keeps the cart until PocketBase confirms acceptance.
4. Server revalidates the request, calculates authoritative cents and writes order/items and (if needed) wallet entries transactionally; returns a confirmed order ID and final total.
5. On success clear Cart Context, navigate to `OrderTrackingScreen`, and refresh order/wallet services. On failure retain cart, display the server's error and allow retry.

### History and reorder

1. `orderService.getMyOrders()` synchronizes pending deliveries for the signed-in account and reads its orders. Details load the owner-visible order, saved item snapshots and rating. History filters the results by store and status.
2. Reorder rebuilds each product or print job using current stock, store hours, options and prices. Cart Context validates the full batch, including quantity and print limits, before committing it. Same-store items merge into the cart. Replacing a different store requires confirmation.
3. Checkout independently revalidates the rebuilt cart, totals and delivery selections.

## 8. Naming conventions and Codex guardrails

- **JavaScript only.** Use `.jsx` for modules that render JSX and `.js` for plain JavaScript modules, including Expo's `index.js` entry point. Add libraries or architectural patterns only with explicit approval.
- **Files/components:** PascalCase React screens/components/navigation/providers (`HomeScreen.jsx`, `StoreCard.jsx`, `AuthContext.jsx`); camelCase functions, hooks, services and utilities (`useCart.js`, `orderService.js`, `formatCurrency`).
- **PocketBase:** lowercase `snake_case` collections and stored fields (`order_items`, `price_cents`); `pb_hooks/*.pb.js` for server scripting; migration files follow PocketBase's generated naming conventions.
- **Services:** service method names are verbs (`getStores`, `getOrder`, `checkout`, `cancelOrder`); provide a consistent interface and normalized errors. Use the SDK from **only** `frontend/src/services/`.
- **Navigation:** named routes and matching screen components; keep route names consistent and avoid direct navigation nesting assumptions inside reusable components.
- **Data:** pass IDs across navigation, fetch details through services; do not store secrets or rely on full stale objects in navigation params.
- **UI:** functional components, Hooks, `FlatList`; basic built-in React Native components. Keep screens focused, small and readable; extract shared components only when reused or substantively long.
- **Rules:** never duplicate authoritative monetary logic solely in React Native; never accept client-provided price/balance/status. Always validate both client-side for UX and server-side for integrity.
- **Error handling:** show user-friendly validation and network failures; handle offline PocketBase gracefully; disable duplicate checkout while in flight and use idempotent server handling.
- **Change discipline:** when adding a file, put it in the existing designated folder; don't create `api/`, `repositories/`, `models/`, `controllers/`, Redux stores or another state layer without a specific need.
- **Scope discipline:** do not generate an Express backend, add AsyncStorage, file-upload tooling, real GPS tracking, payments, realtime/SSE, or new native libraries without an approved scope change.
- **Testing:** manually verify each screen, one-store cart, printing calculation, wallet decline, time cutoff, closed stores, cancellation/refund, demo top-up, history/reorder, token authorization and Expo Go phone connectivity. Add targeted tests only when the app's complexity justifies them.

## 9. Decisions, conflicts and documentation updates

| Item | Decision / outstanding action | Document to update |
|---|---|---|
| Original assignment conflict and approval | The original brief, p. 2, specifies local JSON/mock API and **AsyncStorage** for cart/wallet/orders, with no real backend required. **The instructor has approved PocketBase** for UniExpress; proceed with PocketBase and the documented in-memory cart/no-AsyncStorage architecture. **Do not request PocketBase approval again.** Preserve minimum seed-data counts and simulated payment/tracking. If the existing approval does not explicitly address the separate AsyncStorage grading requirement, clarify only that specific discrepancy without blocking development. | Original brief/project requirement notes (record approval and any AsyncStorage clarification); `docs/TECH_STACK.md` already records approval |
| Backend/server hook necessity | A few PocketBase JS routes are needed for trustworthy wallet/order mutations; this is **not** a custom Express backend. A zero-hook prototype cannot claim secure wallet payments. | `docs/ARCHITECTURE.md`; plan implementing hooks in `docs/DEVELOPMENT_PLAN.md` |
| Tracking consistency | First milestone may use local timer UI to match brief, but delivery/rating based on server status requires server-authorized demo progression; decide milestone prior to integration. | `docs/DEVELOPMENT_PLAN.md` |
| Expo/phone/PocketBase versions | Not yet selected. Match the Expo Go test device; pin a tested PocketBase build before writing migrations/hooks. | `docs/TECH_STACK.md`, `docs/pocketbase-setup.md` |
| Auth persistence | Initial memory-only. Optional `expo-secure-store` stores **token only** if chosen; no app data in AsyncStorage. | `docs/TECH_STACK.md` |
| PocketBase hosting | Local Windows/LAN during development; hosted HTTPS only if needed. Never ship LAN IP or admin credentials as secrets. | `docs/TECH_STACK.md`, deployment notes when decided |
| Data/design details | University ID pattern, faculty list, store hours, actual slot timetable, account funding seed, order-option price table and school email-verification policy need agreement before implementation. | `docs/DEVELOPMENT_PLAN.md` / `docs/pocketbase-seed.md` |

**Document ownership:** `docs/TECH_STACK.md` defines approved tools and dependencies (including confirmed PocketBase instructor approval); **this file** defines layout, data ownership and trust boundaries; `docs/DEVELOPMENT_PLAN.md` should define delivery order, schema/migration/seed milestones, access-rule validation, checkout hooks and phone-demo acceptance checks. No application source files or other project documentation are changed by this architecture proposal.

## 10. Implementation order (brief guidance only)

1. Verify Expo Go/Expo SDK and PocketBase versions; initialize a **JavaScript + React Navigation** Expo app; establish repository rules.
2. Add PocketBase schema/migrations/access rules, seed four stores/25 products/six buildings/five slots; validate LAN access from phone.
3. Build auth/navigation, Home/catalog/store/product screens; add Context cart and printing form with estimates.
4. Implement the **trusted checkout/top-up/cancel/rate backend routes** and test owner isolation, price tampering, wallet insufficiency, retries and atomicity **before** calling wallet/checkout complete.
5. Build checkout, tracking simulation/persistence decision, orders/history/reorder, profile/locations/wallet; test Expo Go demonstration end-to-end.

### Reference documents

- Original *CampusGo – Antonine Campus Delivery Application*, pp. 1–3 (feature, navigation, validation, mock-data and demo requirements).
- Project `docs/TECH_STACK.md`, reviewed 2026-11-04 (confirmed PocketBase/Expo/JavaScript choices, constraints and open decisions).
- PocketBase official docs: https://pocketbase.io/docs/ ; https://pocketbase.io/docs/api-rules-and-filters/ ; https://pocketbase.io/docs/js-routing/ ; https://pocketbase.io/docs/js-event-hooks/
- React Navigation: https://reactnavigation.org/docs/getting-started/
