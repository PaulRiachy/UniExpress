# UniExpress — PocketBase Setup

## Backend version

- PocketBase version: **0.41.1**
- Platform: Windows
- Backend type: PocketBase (SQLite, authentication, REST API)
- Instructor approval: Confirmed

## Local setup

The PocketBase executable is stored locally in the `backend/` directory.

To verify the installed version:

```powershell
.\pocketbase.exe --version
```

For Expo Go on a phone, follow the [Wi-Fi connection checklist](../docs/pocketbase-setup.md#expo-go-connection-checklist). PocketBase's listener and `frontend/.env.local` must use the same current Wi-Fi address and port.

To start a desktop-only server from `backend/`:

```powershell
.\pocketbase.exe serve --dir=./pb_data --migrationsDir=./pb_migrations --hooksDir=./pb_hooks --automigrate=false --http=127.0.0.1:8090
```

## Administrative dashboard

On the development computer, open `/_/` at the address PocketBase is listening on. For a desktop-only server, use `http://127.0.0.1:8090/_/`.

Create the initial PocketBase superuser through the local setup flow. Never store superuser credentials in the React Native application.

## Health check

Local computer:

http://127.0.0.1:8090/api/health

Physical phone:

http://YOUR_PC_LAN_IP:8090/api/health

The computer and phone must be connected to the same reachable network.

## Expo connection

The React Native application uses the PocketBase JavaScript SDK.

Configure the backend URL in `frontend/.env.local` (copy `frontend/.env.example` on a fresh checkout):

```dotenv
EXPO_PUBLIC_POCKETBASE_URL=http://YOUR_PC_LAN_IP:8090
```

Do not use localhost as the PocketBase URL when testing on a physical phone.

## Repository structure

- `pb_migrations/` — Version-controlled schema, seed and index migrations
- `pb_hooks/` — Authenticated checkout, cancellation, demo wallet, tracking sync and rating routes
- `seed/` — Synthetic sample data (Phase 6)
- `tests/` — Node integration checks against disposable PocketBase instances
- `pb_data/` — Local database and uploaded files; never commit
- `pocketbase.exe` — Local executable; never commit

## Security

Never commit:

- The PocketBase executable
- `pb_data/`
- `.env.local`
- Superuser credentials or authentication tokens
- Private student or staff information

## Development status

Phase 11 tracking and rating use the existing PocketBase collections. Restart the server with the hooks directory when updating an existing install. Run `node backend/tests/verify-phase11.cjs` from the repository root for the disposable integration checks. [Phase 11 report](../docs/PHASE_11_VERIFICATION.md)

Phase 10 setup and checkout verification are recorded in the [PocketBase setup guide](../docs/pocketbase-setup.md) and the [Phase 10 report](../docs/PHASE_10_VERIFICATION.md). From the repository root, run `node backend/tests/verify-phase10.cjs` against a disposable database.

Current Phase 6 setup, schema decisions, migration/seed commands and preservation procedures are documented in [docs/pocketbase-setup.md](../docs/pocketbase-setup.md). Test evidence and the local dashboard checkpoint are in [docs/PHASE_6_VERIFICATION.md](../docs/PHASE_6_VERIFICATION.md).

- PocketBase 0.41.1 executable verified.
- Server startup: Verified during Phase 5.
- Superuser creation: Pending verification.
- PC health check: Verified during Phase 5.
- Phone connectivity check: User confirmed on 2026-11-10.
- React Native SDK integration: Phase 5 completed, as confirmed by the user.
- Phase 6 schema and synthetic seed: Applied locally; restart the server and review the dashboard. No manual schema creation is required.

## Official documentation

https://pocketbase.io/docs/
