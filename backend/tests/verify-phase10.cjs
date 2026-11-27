const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const net = require("node:net");
const { randomUUID } = require("node:crypto");
const { spawn, spawnSync } = require("node:child_process");
const { once } = require("node:events");

const backend = path.resolve(__dirname, "..");
const binary = path.join(
  backend,
  process.platform === "win32" ? "pocketbase.exe" : "pocketbase"
);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "uniexpress-phase10-"));
const hooks = path.join(temp, "hooks");
const flags = [
  "--dir=" + path.join(temp, "data"),
  "--migrationsDir=" + path.join(backend, "pb_migrations"),
  "--hooksDir=" + hooks,
  "--automigrate=false",
];
let server;
let base;
let serverOutput = "";
let requests = 0;

function setup(args) {
  const result = spawnSync(binary, [...args, ...flags], {
    cwd: backend,
    encoding: "utf8",
    windowsHide: true,
  });
  assert.equal(
    result.status,
    0,
    result.stderr || result.stdout || "PocketBase setup failed."
  );
}

async function api(method, url, token, body, expected = 200) {
  const response = await fetch(base + "/api/" + url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: token } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  requests++;
  assert.equal(
    response.status,
    expected,
    `${method} ${url} ${JSON.stringify(data)}`
  );
  return data;
}

const collection = (name, suffix = "") =>
  `collections/${name}/records${suffix}`;
const endpoint = "uniexpress/checkout";
const topUp = "uniexpress/wallet/demo-topup";
const cancel = (orderId) => `uniexpress/orders/${orderId}/cancel`;

function checkServerSchedule(store, hours, allDayHours, slot) {
  const { validateSchedule } = require("../pb_hooks/campusSchedule.js");
  global.BadRequestError = class extends Error {};
  const readRecord = (row) => ({
    id: row.id,
    getInt: (field) => row[field],
    getString: (field) => row[field],
    getBool: (field) => row[field],
  });
  const database = (schedule) => ({
    findRecordsByFilter: (
      collection,
      filter,
      sort,
      limit,
      offset,
      { weekday }
    ) => schedule.filter((row) => row.weekday === weekday).map(readRecord),
  });
  const validate = (date, now, window = slot, schedule = hours) =>
    validateSchedule(
      database(schedule),
      readRecord(store),
      readRecord(window),
      date,
      Date.parse(now)
    );
  try {
    assert.equal(
      validate("2026-11-16", "2026-11-16T07:30:00Z"),
      "2026-11-16T07:45:00.000Z"
    );
    assert.throws(
      () => validate("2026-11-16", "2026-11-16T07:30:00.001Z"),
      /too soon/
    );
    assert.throws(
      () => validate("2026-11-16", "2026-11-16T07:45:00Z"),
      /has passed/
    );
    assert.throws(
      () => validate("2026-11-16", "2026-11-16T15:00:00Z"),
      /store is closed/
    );
    assert.throws(
      () => validate("2026-11-21", "2026-11-16T07:29:00Z"),
      /store's hours/
    );
    assert.throws(
      () =>
        validate("2026-11-16", "2026-11-16T07:29:00Z", {
          ...slot,
          end_time: "17:01",
        }),
      /store's hours/
    );
    assert.equal(
      validate("2026-07-06", "2026-07-06T06:30:00Z"),
      "2026-07-06T06:45:00.000Z"
    );
    assert.throws(
      () => validate("2032-01-05", "2032-01-05T09:30:00Z"),
      /scheduling is unavailable/
    );
    for (const instant of [
      "2026-11-20T21:59:59.999Z",
      "2026-11-20T22:00:00Z",
    ]) {
      assert.equal(
        validate("2026-11-21", instant, slot, allDayHours),
        "2026-11-21T07:45:00.000Z"
      );
    }
    assert.throws(
      () => validate("2026-11-21", "2026-11-21T07:35:00Z", slot, allDayHours),
      /too soon/
    );
  } finally {
    delete global.BadRequestError;
  }
}

async function rejected(body, user, pattern) {
  const response = await api("POST", endpoint, user, body, 400);
  assert.match(response.message, pattern);
}

async function run() {
  fs.cpSync(path.join(backend, "pb_hooks"), hooks, { recursive: true });
  fs.writeFileSync(
    path.join(hooks, "test-fixture.pb.js"),
    `
    routerAdd("GET", "/api/phase10-runtime", (e) => e.json(200, { intl: typeof Intl }));
    onRecordCreate((e) => {
      if (e.record.getString("kind") === "payment") {
        const order = e.app.findRecordById("orders", e.record.getString("order"));
        if (order.getString("room") === "ROLLBACK") throw new BadRequestError("Test rollback.");
      }
      e.next();
    }, "wallet_transactions");
  `
  );
  setup(["migrate", "up"]);
  const adminEmail = "phase10-" + randomUUID() + "@example.invalid";
  const password = randomUUID();
  setup(["superuser", "create", adminEmail, password]);
  const socket = net.createServer();
  await new Promise((resolve) => socket.listen(0, "127.0.0.1", resolve));
  const port = socket.address().port;
  await new Promise((resolve) => socket.close(resolve));
  base = "http://127.0.0.1:" + port;
  server = spawn(binary, ["serve", "--http=127.0.0.1:" + port, ...flags], {
    cwd: backend,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  for (const stream of [server.stdout, server.stderr]) {
    stream.on("data", (chunk) => {
      serverOutput = (serverOutput + chunk).slice(-30000);
    });
  }
  let ready = false;
  for (let attempt = 0; attempt < 100 && !ready; attempt++) {
    try {
      ready = (await fetch(base + "/api/health")).ok;
    } catch {}
    if (!ready) await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.ok(ready, "Disposable PocketBase did not start.");
  assert.equal((await api("GET", "phase10-runtime")).intl, "undefined");
  const admin = (
    await api("POST", "collections/_superusers/auth-with-password", null, {
      identity: adminEmail,
      password,
    })
  ).token;
  for (const [email, id] of [
    ["phase10-a@ua.edu.lb", "P10-001"],
    ["phase10-b@ua.edu.lb", "P10-002"],
  ]) {
    await api("POST", collection("users"), null, {
      email,
      password,
      passwordConfirm: password,
      name: "Demo Student",
      university_id: id,
      account_type: "student",
      faculty: "Demo",
      phone: "000",
    });
  }
  process.env.EXPO_PUBLIC_POCKETBASE_URL = base;
  const auth = await import("../../frontend/src/services/authService.js");
  const orders = await import("../../frontend/src/services/orderService.js");
  const stores = await import("../../frontend/src/services/catalogService.js");
  const wallet = await import("../../frontend/src/services/walletService.js");
  const delivery =
    await import("../../frontend/src/services/deliveryService.js");
  const checkout = await import("../../frontend/src/utils/checkout.js");
  const { getCampusTime } =
    await import("../../frontend/src/utils/campusTime.js");
  await auth.login("phase10-a@ua.edu.lb", password);
  const a = (
    await api("POST", "collections/users/auth-with-password", null, {
      identity: "phase10-a@ua.edu.lb",
      password,
    })
  ).token;
  const b = (
    await api("POST", "collections/users/auth-with-password", null, {
      identity: "phase10-b@ua.edu.lb",
      password,
    })
  ).token;
  const catalog = require("../seed/catalog.json");
  const cafeteria = catalog.stores[0];
  const printer = catalog.stores.find(
    (record) => record.category === "Printing"
  );
  const sandwich = catalog.products.find(
    (record) => record.name === "Cheese Sandwich"
  );
  const water = catalog.products.find((record) => record.name === "Water");
  const coffee = catalog.products.find((record) => record.name === "Espresso");
  const outOfStock = catalog.products.find((record) => !record.in_stock);
  const building = (await delivery.getBuildings())[0];
  const slots = await delivery.getDeliverySlots();
  const slot = slots[0];
  const campus = getCampusTime();
  const today = Date.parse(campus.date + "T00:00:00Z");
  const date = (offset) =>
    new Date(today + offset * 86400000).toISOString().slice(0, 10);
  const hoursFor = (store, weekday) =>
    catalog.store_hours.find(
      (hours) => hours.store === store.id && hours.weekday === weekday
    );
  const patch = (name, id, data) =>
    api("PATCH", collection(name, "/" + id), admin, data);
  const product = (record, quantity = 1) => ({
    type: "product",
    productId: record.id,
    quantity,
    options: [],
  });
  const spec = {
    documentName: "Lecture notes",
    pages: 10,
    copies: 2,
    color: "Color",
    sides: "Double-sided",
    binding: "Spiral",
  };
  const print = (fields) => ({
    type: "printing",
    printSpec: { ...spec, ...fields },
  });
  const input = (fields = {}) => ({
    storeId: cafeteria.id,
    items: [product(sandwich)],
    buildingId: building.id,
    room: "  B-20  ",
    slotId: slot.id,
    deliveryDate: date(1),
    paymentMethod: "cash",
    requestId: randomUUID(),
    ...fields,
  });
  const ledger = (token = a) =>
    api("GET", collection("wallet_transactions"), token);
  const listOrders = () => api("GET", collection("orders"), a);

  const benchmark = new Date("2026-11-16T07:35:00Z"); // 09:35 Beirut, 15-minute prep.
  const seedStore = {
    ...cafeteria,
    hours: catalog.store_hours.filter((row) => row.store === cafeteria.id),
  };
  const demoStore = await stores.getStoreById(cafeteria.id);
  checkServerSchedule(cafeteria, seedStore.hours, demoStore.hours, slot);
  const weekend = checkout.getDeliveryDates(
    demoStore,
    slots,
    new Date("2026-11-20T21:59:59.999Z")
  );
  assert.equal(weekend[0].date, "2026-11-21");
  assert.equal(weekend[0].slots[0].id, slot.id);
  const dates = checkout.getDeliveryDates(seedStore, slots, benchmark);
  assert.equal(dates[0].date, "2026-11-16");
  assert.ok(!dates[0].slots.some((record) => record.id === slot.id));
  assert.equal(
    checkout.getDeliveryDates(
      seedStore,
      slots,
      new Date("2026-11-15T10:00:00Z")
    ).length,
    0
  );
  assert.ok(
    dates.every((entry) => ![0, 6].includes(new Date(entry.date).getUTCDay()))
  );
  assert.deepEqual(
    checkout.checkoutItems([
      { ...product(sandwich), name: sandwich.name, unitPriceCents: 1 },
      { type: "printing", printSpec: spec, pageCount: 200, unitPriceCents: 1 },
    ]),
    [product(sandwich), print()]
  );

  await api("POST", endpoint, null, input(), 401);
  await api(
    "POST",
    topUp,
    null,
    { amountCents: 500, requestId: randomUUID() },
    401
  );
  await rejected(input({ room: " " }), a, /room number/);
  await rejected(input({ totalCents: 1 }), a, /unsupported/);
  await rejected(input({ userId: "anything" }), a, /unsupported/);
  await rejected(
    input({ items: [{ ...product(sandwich), options: ["fake"] }] }),
    a,
    /options/
  );
  for (const options of [
    ["chips"],
    ["small", "large"],
    [{ id: "medium", label: "Fake", price_delta_cents: -500 }],
  ]) {
    await rejected(
      input({ items: [{ ...product(sandwich), options }] }),
      a,
      /options/
    );
  }
  await rejected(
    input({
      items: [product(sandwich), { ...product(sandwich), options: ["medium"] }],
    }),
    a,
    /one cart line/
  );
  await rejected(
    input({ items: [print({ pages: 100 }), print()] }),
    a,
    /200 pages/
  );
  await rejected(
    input({ items: [print({ copies: 0 })] }),
    a,
    /page and copy counts/
  );

  const current = hoursFor(cafeteria, campus.weekday);
  await patch("store_hours", current.id, { is_closed: true });
  await rejected(input(), a, /store is closed/);
  await patch("store_hours", current.id, { is_closed: false });
  for (const fields of [{ opens_at: "24:00" }, { closes_at: "24:01" }]) {
    await api(
      "PATCH",
      collection("store_hours", "/" + current.id),
      admin,
      fields,
      400
    );
  }

  // Make the other disposable test stores available on weekends and after hours.
  for (const store of [
    printer,
    catalog.stores.find((record) => record.id === outOfStock.store),
  ]) {
    const tomorrow = new Date(date(1)).getUTCDay();
    for (const weekday of [campus.weekday, tomorrow]) {
      await patch("store_hours", hoursFor(store, weekday).id, {
        is_closed: false,
        opens_at: "00:00",
        closes_at: "24:00",
      });
    }
  }
  await rejected(input({ deliveryDate: date(-1) }), a, /next seven days/);
  await rejected(input({ deliveryDate: "2026-02-30" }), a, /next seven days/);
  await rejected(input({ deliveryDate: date(7) }), a, /next seven days/);
  await rejected(
    input({ buildingId: "b99999999999999" }),
    a,
    /available campus building/
  );
  await rejected(
    input({ slotId: "d99999999999999" }),
    a,
    /available class break/
  );
  await rejected(
    input({ items: [product(water)] }),
    a,
    /minimum order subtotal is \$2\.00/
  );
  await rejected(input({ items: [product(coffee)] }), a, /same store/);
  await rejected(
    input({ storeId: outOfStock.store, items: [product(outOfStock)] }),
    a,
    /out of stock/
  );
  await rejected(
    input({ paymentMethod: "wallet" }),
    a,
    /Insufficient wallet balance/
  );
  assert.equal((await listOrders()).totalItems, 0);
  assert.equal((await ledger()).totalItems, 0);

  const topUpId = randomUUID();
  assert.equal((await wallet.demoTopUp(1000, topUpId)).balanceCents, 1000);
  assert.equal((await wallet.demoTopUp(1000, topUpId)).balanceCents, 1000);
  await api("POST", topUp, a, { amountCents: 500, requestId: topUpId }, 400);
  await api(
    "POST",
    topUp,
    a,
    { amountCents: 150000, requestId: randomUUID() },
    400
  );
  await rejected(
    input({ paymentMethod: "wallet", room: "ROLLBACK" }),
    a,
    /Test rollback/
  );
  assert.equal((await listOrders()).totalItems, 0);
  assert.equal(
    (await api("GET", collection("order_items"), admin)).totalItems,
    0
  );
  assert.equal(await wallet.getBalance(), 1000);
  assert.equal((await ledger()).totalItems, 1);

  const walletOrder = input({ paymentMethod: "wallet" });
  const currentSandwichPrice = 275;
  await patch("products", sandwich.id, { price_cents: currentSandwichPrice });
  const [first, duplicate] = await Promise.all([
    orders.checkout(walletOrder),
    orders.checkout(walletOrder),
  ]);
  assert.deepEqual(first, duplicate);
  assert.equal(first.totalCents, 325);
  await rejected(
    { ...walletOrder, room: "Other" },
    a,
    /different order details/
  );
  const persisted = await orders.getOrder(first.orderId);
  assert.equal(persisted.subtotal_cents, 275);
  assert.equal(persisted.delivery_fee_cents, 50);
  assert.equal(persisted.room, "B-20");
  assert.equal(persisted.status, "received");
  assert.equal(
    getCampusTime(new Date(persisted.estimated_delivery_at)).date,
    walletOrder.deliveryDate
  );
  assert.equal(
    getCampusTime(new Date(persisted.estimated_delivery_at)).minutes,
    9 * 60 + 45
  );
  assert.equal(persisted.checkout_request_id, undefined);
  const lines = (await api("GET", collection("order_items"), a)).items;
  assert.equal(lines.length, 1);
  assert.equal(lines[0].unit_price_cents, 275);
  assert.equal(await wallet.getBalance(), 675);
  const payments = (await wallet.getWalletTransactions()).items.filter(
    (item) => item.kind === "payment"
  );
  assert.equal(payments.length, 1);
  assert.equal(payments[0].expand?.order?.expand?.store?.name, cafeteria.name);

  await api("POST", cancel(first.orderId), null, null, 401);
  await api("POST", cancel(first.orderId), b, null, 404);
  await api("GET", collection("orders", "/" + first.orderId), b, null, 404);
  assert.equal((await ledger(b)).totalItems, 0);
  const walletId = (await api("GET", collection("wallets"), a)).items[0].id;
  await api(
    "PATCH",
    collection("wallets", "/" + walletId),
    a,
    { balance_cents: 9999 },
    403
  );
  await api(
    "PATCH",
    collection("orders", "/" + first.orderId),
    a,
    { status: "delivered" },
    403
  );
  await api(
    "POST",
    collection("wallet_transactions"),
    a,
    { amount_cents: 1 },
    403
  );

  const [cancelled, repeated] = await Promise.all([
    orders.cancelOrder(first.orderId),
    orders.cancelOrder(first.orderId),
  ]);
  assert.equal(cancelled.status, "cancelled");
  assert.deepEqual(cancelled, repeated);
  assert.equal(await wallet.getBalance(), 1000);
  const refunds = (await ledger()).items.filter(
    (item) => item.kind === "refund"
  );
  assert.equal(refunds.length, 1);
  assert.equal(refunds[0].amount_cents, 325);
  assert.equal(refunds[0].balance_after_cents, 1000);

  const cash = await orders.checkout(input({ items: [product(water, 10)] }));
  assert.equal(cash.totalCents, 1050);
  assert.equal((await orders.getOrder(cash.orderId)).delivery_fee_cents, 50);
  const freeDelivery = await orders.checkout(
    input({ items: [product(water, 11)] })
  );
  assert.equal(freeDelivery.totalCents, 1100);
  assert.equal(
    (await orders.getOrder(freeDelivery.orderId)).delivery_fee_cents,
    0
  );
  assert.equal(await wallet.getBalance(), 1000);
  const minimum = await orders.checkout(input({ items: [product(water, 2)] }));
  assert.equal(minimum.totalCents, 250);
  await patch("orders", cash.orderId, { status: "preparing" });
  await assert.rejects(
    orders.cancelOrder(cash.orderId),
    /Only a received order/
  );
  const printOrder = await orders.checkout(
    input({ storeId: printer.id, items: [print()] })
  );
  assert.equal(printOrder.totalCents, 700);
  assert.equal(
    (await orders.cancelOrder(printOrder.orderId)).status,
    "cancelled"
  );
  assert.equal((await ledger()).totalItems, 3);

  const variants = input({
    items: [
      { ...product(sandwich, 2), options: ["chips", "small"] },
      { ...product(sandwich), options: ["large", "side-salad"] },
    ],
  });
  const configuredOrder = await orders.checkout(variants);
  const reorderedIds = variants.items.map((item) => ({
    ...item,
    options: [...item.options].reverse(),
  }));
  assert.deepEqual(
    await orders.checkout({ ...variants, items: reorderedIds }),
    configuredOrder
  );
  const configuredLines = await orders.getOrderItems(configuredOrder.orderId);
  const small = configuredLines.find((line) => line.quantity === 2);
  const large = configuredLines.find((line) => line.quantity === 1);
  assert.deepEqual(small.selected_options_json, [
    { id: "small", label: "Small" },
    { id: "chips", label: "Side of chips" },
  ]);
  assert.deepEqual(large.selected_options_json, [
    { id: "large", label: "Large" },
    { id: "side-salad", label: "Side salad" },
  ]);
  assert.equal(small.unit_price_cents, currentSandwichPrice + 25);
  assert.equal(large.unit_price_cents, currentSandwichPrice + 125);
  assert.equal(
    configuredOrder.totalCents,
    small.unit_price_cents * 2 + large.unit_price_cents + 50
  );

  for (const amount of [2000, 2000, 2000, 2000, 1000]) {
    await wallet.demoTopUp(amount, randomUUID());
  }
  assert.equal(await wallet.getBalance(), 10000);
  await assert.rejects(wallet.demoTopUp(500, randomUUID()), /above \$100/);
  console.log(
    `PASS: Phase 10 checkout, services, authorization, atomic rollback, concurrent retry, pricing, refunds, wallet cap, and slot preview (${requests} direct HTTP checks).`
  );
}

run()
  .catch((cause) => {
    console.error(cause);
    console.error(
      serverOutput
        .split(/\r?\n/)
        .filter((line) =>
          /ERROR|validation|register|TypeError|ReferenceError/i.test(line)
        )
        .slice(-18)
        .join("\n")
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server && server.exitCode === null) {
      const closed = once(server, "close");
      server.kill();
      await closed;
    }
    fs.rmSync(temp, { recursive: true, force: true, maxRetries: 3 });
  });
