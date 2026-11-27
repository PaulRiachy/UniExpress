# PocketBase schema and sample data — Phase 6

**Phase 7 update (2026-11-14):** The third migration enables validated registration; owner/profile rules and all catalog/money/order restrictions remain. Earlier Phase 6 descriptions of locked registration are historical. See [Phase 7 verification](PHASE_7_VERIFICATION.md) for current behavior, existing ID validation and the pending verification-policy decision.

**Phase 10 update (2026-11-26):** Apply the request-ID migration and start PocketBase with `--hooksDir=./pb_hooks` to register checkout, cancellation and demo top-up. See [Phase 10 verification](PHASE_10_VERIFICATION.md) for the acceptance checks.

**Phase 11 update (2026-11-26):** Restart PocketBase from `backend/` with the hooks directory to load the delivery sync and rating routes. These routes use the existing orders and ratings schema. See [Phase 11 verification](PHASE_11_VERIFICATION.md) for the delivery and reorder checks.
Use the pinned **PocketBase 0.41.1** executable and Node.js already required by Expo. No extra framework, SDK, credentials file or database server is needed to migrate or test the schema.

If you are updating a checkout from before the folder split, stop PocketBase and move your ignored executable and `pb_data/` from the old `pocketbase/` directory into `backend/` before the first launch there. Keep the whole data directory together, including any uploads and backups. Move the root `.env.local` to `frontend/.env.local` and install frontend dependencies with `npm.cmd ci` from `frontend/`. Check the destination first if it already has a local database or environment file.

## Apply on a teammate's machine or an existing local database

1. Stop the PocketBase server before a planned migration and take a private backup of the full `backend/pb_data/` directory (including uploaded files). Keep backups outside version control. Preserve the existing executable and `frontend/.env.local`; neither belongs in Git.
2. From the repository root:

   ```powershell
   Set-Location backend
   .\pocketbase.exe --version
   .\pocketbase.exe migrate up --dir=./pb_data --migrationsDir=./pb_migrations --hooksDir=./pb_hooks --automigrate=false
   .\pocketbase.exe serve --dir=./pb_data --migrationsDir=./pb_migrations --hooksDir=./pb_hooks --automigrate=false --http=127.0.0.1:8090
   ```

   Run from `backend/` because the sample-data migration loads `./seed/*.json`. `--automigrate=false` disables generation of dashboard-change migrations. Pending application migrations may still run at startup. Restart an already-running server after applying migrations so it refreshes cached collections.
3. Open the PC dashboard at `http://127.0.0.1:8090/_/` using your existing local superuser. On a new installation, use the local initial setup flow. Never paste credentials into mobile code, migrations, seed JSON or tracked documentation.
4. Verify 14 application collections, the seed counts below, and the collection API rules. The migration is the schema source of truth; no manual collection creation or public-write rule changes are required.

## Expo Go connection checklist

The local setup command above listens on `127.0.0.1` for desktop use. For Expo Go on a phone, PocketBase needs to listen on the PC's Wi-Fi address. If localhost returns HTTP 200 but the Wi-Fi address refuses or times out, check the listener before changing app code.

1. Put the phone and PC on the same trusted private Wi-Fi. Run `ipconfig` and take the IPv4 address from the active Wi-Fi adapter. Recheck it after switching networks. Ignore VPN and virtual adapter addresses.
2. Stop the desktop PocketBase process if it is already running. Start PocketBase from `backend/` with the current Wi-Fi address and the existing local database.

   ```powershell
   $lanIp = Read-Host 'PC Wi-Fi IPv4 address'
   .\pocketbase.exe serve --dir=./pb_data --migrationsDir=./pb_migrations --hooksDir=./pb_hooks --automigrate=false --http="${lanIp}:8090"
   ```

3. In another terminal, run `netstat -ano -p tcp | Select-String ':8090.*LISTENING'`. Confirm that the Wi-Fi address is listening. Set `EXPO_PUBLIC_POCKETBASE_URL` in `frontend/.env.local` to `http://<PC_WIFI_IPV4>:8090` using that same address.
4. Open `http://<PC_WIFI_IPV4>:8090/api/health` on the PC and in the phone's browser. A localhost health check or a passing disposable test cannot verify this connection. If the PC succeeds and the phone fails, check the shared Wi-Fi, client isolation, VPN, and Windows Firewall's private-network access for PocketBase.
5. Start Metro with `npm.cmd start` from `frontend/`. If the URL changed, stop the old Metro process first. Reload Expo Go and check the PocketBase status at the bottom of Login. Tap it to retry. Sign in and refresh the catalog to check store loading.
6. For checkout setup, send an unauthenticated `POST` to `/api/uniexpress/checkout` at the same base URL. HTTP 401 confirms the route is registered and requires sign-in. If it returns 404, confirm the process started from `backend/` with the hooks directory and restart it after the migration.
7. For Phase 11, check for the same HTTP 401 response from an unauthenticated `POST` to `/api/uniexpress/orders/sync-delivery`. This confirms the Wi-Fi listener has loaded the new hooks.

## Migrations and repeatable seed import

`backend/pb_migrations/1794268800_phase6_collections.js` creates the schema and configures the default empty `users` auth collection. It refuses to overwrite any existing application collection and refuses to alter a populated users collection. If it reports a conflict, keep the backup and prepare a reviewed additive migration for that database; do not delete its collections or users to make the import work.

`backend/pb_migrations/1794268801_phase6_sample_data.js` imports the versioned synthetic JSON in `backend/seed/` in relation order. It runs through the PocketBase record validation APIs in the migration transaction. It rejects conflicting seed IDs or unique keys rather than overwriting data. Failed pending migrations roll back as a transaction. This behavior is tested for an existing catalog conflict.

`migrate up` applies each migration once. Repeating it is a no-op and preserves later catalog edits. Do not edit the applied seed JSON or delete migration-history entries to reseed. Add a new migration for future changes. To reproduce the original demo data, apply the same migrations to a **new, separate database**. Do not clear the current `pb_data` directory.

These migrations intentionally refuse `migrate down`: dropping a collection or deleting referenced seed rows could destroy data. Recover using the private pre-migration backup after stopping the server, or write a forward corrective migration. Never restore database files over a running server.

| Source | Imported records |
|---|---|
| `backend/seed/catalog.json` | 4 stores, 28 daily-hours records, 4 product categories, 25 products |
| `backend/seed/campus.json` | 6 buildings, 5 delivery slots |
| `backend/seed/pricing.json` | 1 active pricing policy |
| `backend/seed/product-photos.json` | Photo URLs and original source pages for the 25 demo products |

The demo records represent a fictional campus catalog. Printing uses a simulated job form. Store logos are optional. The catalog photo migration `1795651200_catalog_product_photos.js` fills blank images for matching seeded product IDs and names, and preserves administrator-supplied images. Product photos load from their HTTPS URLs and the app shows a placeholder if the photo is missing or unreachable. The photos depict representative products. The manifest links to every original photo page. [Pexels License](https://www.pexels.com/license/)

Migration `1795651202_store_descriptions.js` fills blank and original placeholder descriptions for the four demo stores. It preserves custom descriptions. The app uses bundled photos for the store banners and as fallback thumbnails on Home. [Store photo credits](PHASE_8_VERIFICATION.md#store-banners)

Migration `1795651203_product_descriptions.js` fills blank and original placeholder descriptions for seeded products. It also gives the two notebook records names based on their binding. The migration preserves custom descriptions, avoids product-name conflicts and keeps the same IDs, prices and image URLs.

Migration `1795651204_profile_dark_mode.js` adds the `users.dark_mode` preference. Existing accounts default to light mode. Users can change their own preference from Profile, and existing user access rules apply.

Migration `1795651206_product_choices.js` adds Small, Medium and Large to the food and drink catalog, with chips and side salad as food extras. It fills empty option arrays and preserves any existing option configuration. PocketBase checkout validates option IDs, calculates the price and saves option names on the receipt.

## Validation and documented demo decisions

- Money uses bounded, nonnegative integer-cent number fields (`onlyInt`). PocketBase stores zero as the default for omitted numeric fields; zero-valued money is allowed, including a zero wallet balance. Transaction `amount_cents` is a positive magnitude; `kind` indicates top-up/payment/refund direction. There is no client balance mutation.
- The minimum is 200 cents. Delivery costs 50 cents up to and including a subtotal of 1000 cents. Delivery is free above 1000 cents. Checkout enforces the stored policy.
- Demo printing rates are 5 cents per B&W page, 25 cents per color page and 150 cents per spiral binding. Stapling and duplex carry no surcharge. Food and drink base prices are for Medium. Small subtracts 25 cents and Large adds 50 cents. Chips add 50 cents and side salad adds 75 cents.
- The seeded Cafeteria is open 24/7 for testing. Migration `1795651201_cafeteria_demo_hours.js` sets all seven days to `00:00–24:00` in **Asia/Beirut** and leaves the other stores' hours in place. The other demo stores start with weekday hours of 08:00–17:00. `24:00` is an end-of-day value for store closing times. Checkout still requires an eligible future class break and the store's preparation lead time. When today's breaks have passed, a later eligible date is available in checkout.
- Users require university-domain email, full name, account type, university ID, faculty and phone. Email domains are restricted to `ua.edu.lb`; password minimum remains 8. IDs are unique and provisionally accept 3–32 alphanumeric/hyphen characters, beginning alphanumeric. This is a conservative demo format, **not a claimed official university ID format**. Exact institutional IDs/phone/faculty policies and email verification must be finalized in Phase 7. Public registration stays locked until then.
- Unique indexes cover university IDs, store names, store/day hours, category/store names, product/store names, building codes, slot windows, saved-location labels per user, wallet per user, rating per order and a single active pricing policy. Additional indexes support owner/history, category, order, wallet and store lookup.
- Relations are single-record, validated targets and **non-cascading** to avoid accidental data removal. Optional relations include a print item's product and a transaction's order. Price/order JSON options are bounded in size; their business structure and cross-record consistency must be checked by future trusted endpoints.

## Access policy

| Collections | Read | Create / update / delete by ordinary clients |
|---|---|---|
| `stores`, `store_hours`, `product_categories`, `products`, `buildings`, `delivery_slots` | Public, including demo inactive/out-of-stock records for display | Locked |
| `pricing_rules` | Public for active policy only | Locked |
| `users` | Own record only, including list filtering | Create/delete locked; owner can edit ordinary profile fields; email, verified, ID, account type, password, token key and email visibility changes blocked; manage rule locked |
| `saved_locations` | Own only | Own create/edit/delete; user spoofing and ownership reassignment blocked |
| `orders`, `order_items` | Owner; order items follow `order.user` | Locked |
| `wallets`, `wallet_transactions`, `ratings` | Own only | Locked |

Superusers are trusted administrators and can bypass collection API rules. There are no client SDK calls, credentials or authentication screens in this phase. Later checkout/top-up/refund/status/rating operations must remain server-authorized and transactional; do not unlock direct collection writes to build those features.

## Run the reproducible integration suite

From the repository root, after installing dependencies in `frontend/`:

```powershell
node backend/tests/verify-service-errors.cjs
node backend/tests/verify-phase6.cjs
node backend/tests/verify-phase8.cjs
```

The integration suites use Node built-ins and the pinned executable, creates fresh OS-temporary databases, generates temporary random credentials, tests real HTTP requests as anonymous/owner/unrelated users, stops its private loopback server and removes its temporary data. It does not access the app's `frontend/.env.local` or current `pb_data`, and never logs credentials. It validates seed counts, field rules, uniqueness, all relation targets, access restrictions, migration repeatability and preservation on schema conflict.

See [Phase 6 verification](PHASE_6_VERIFICATION.md) for the actual results and remaining local review checkpoint. Official references: [migrations](https://pocketbase.io/docs/js-migrations/), [collection APIs](https://pocketbase.io/docs/js-collections/), [access rules](https://pocketbase.io/docs/api-rules-and-filters/).
