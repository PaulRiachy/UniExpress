# UniExpress

UniExpress is a campus delivery app for students and staff. Browse the Cafeteria, Coffee Corner, Bookstore & Stationery, or Printing Office, then choose a building, room, and class break for delivery. Printing, payment, and delivery tracking are simulated for the coursework.

## Setup on Windows

Use PowerShell and open the project folder that contains `frontend/` and `backend/`.

- Install Node.js 24 with npm.
- Install Expo Go for SDK 58 on your phone. [Expo Go installation](https://expo.dev/go)
- The pinned Windows PocketBase **0.41.1** executable is included at `backend/pocketbase.exe`.

### 1. Start PocketBase

Connect the PC and phone to the same trusted Wi-Fi. Run `ipconfig` and use the IPv4 address under the active Wi-Fi adapter. In the first PowerShell terminal, run these commands from the project root. The migration creates the local database and loads the sample catalog, buildings, and class breaks.

```powershell
Set-Location backend
.\pocketbase.exe --version
.\pocketbase.exe migrate up --dir=./pb_data --migrationsDir=./pb_migrations --hooksDir=./pb_hooks --automigrate=false
if ($LASTEXITCODE -ne 0) { throw 'PocketBase migration failed. Check the error above.' }
$lanIp = Read-Host 'Enter the PC Wi-Fi IPv4 address'
.\pocketbase.exe serve --dir=./pb_data --migrationsDir=./pb_migrations --hooksDir=./pb_hooks --automigrate=false --http="${lanIp}:8090"
```

Leave this terminal running. On the phone, open the same address with `/api/health` appended, for example `http://192.168.1.10:8090/api/health`. Continue once the phone gets a successful response. [Wi-Fi troubleshooting](backend/pocketbase-setup.md#expo-go-connection-checklist)
If it doesn't connect, try: ./pocketbase.exe serve --http="0.0.0.0:8090"

### 2. Configure the app

Open a second PowerShell terminal at the project root and run the following.

```powershell
Set-Location frontend
npm.cmd ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Open `frontend/.env.local` and set the URL to the same Wi-Fi address and port you used for PocketBase. Replace `192.168.1.10` with your PC's address.

```dotenv
EXPO_PUBLIC_POCKETBASE_URL=http://192.168.1.10:8090
```

### 3. Open UniExpress on your phone

From `frontend/`, start Expo and scan the QR code with Expo Go.

```powershell
npm.cmd start
```

Check the PocketBase status at the bottom of Login. Use **Sign Up** to create a test account with an `@ua.edu.lb` email, then return to Login and sign in. If the PC's Wi-Fi address changes, restart PocketBase on the new address, update `.env.local`, and restart Expo.

## Features

| Tab     | What you can do                                                                                                                                      |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home    | Search and filter stores, check opening hours and the next eligible delivery, choose food and drink sizes or food extras, and configure a print job. |
| Cart    | Review one store's items, then choose a building, room, and eligible break at checkout. Pay with the campus wallet or cash.                          |
| Orders  | Track the delivery, cancel while it is Received, tap stars to rate a delivered order, and reorder from history.                                      |
| Profile | Edit your details, save locations, switch to dark mode, and view or top up the wallet.                                                               |

**Try a first order.** Open the seeded Cafeteria, which is open 24/7 for testing. Add two Medium Waters, choose an available building, room, and break, and place a cash order. The seeded subtotal is $2.00, and the total is $2.50. Delivery costs $0.50 up to and including a $10 subtotal and is free above $10. Watch the order reach Delivered, then try the star rating.

## How the project works

The JavaScript app uses React Native and Expo for the screens, and React Navigation for the tabs and stacks. The cart lives in memory while you use the app. The instructor-approved PocketBase backend stores accounts, catalog data, orders, wallet transactions, and saved locations. The app previews prices and schedules, and PocketBase validates them before saving an order or changing the wallet balance.

| Folder                                       | What to look for                                                                                |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `frontend/src/`                              | Screens, reusable UI, navigation, shared state, and the service functions that call PocketBase. |
| `backend/pb_migrations/` and `backend/seed/` | Database setup and sample data.                                                                 |
| `backend/pb_hooks/`                          | Server-side checkout, wallet, delivery status, cancellation, and rating rules.                  |
