const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const net = require("node:net");
const { randomUUID } = require("node:crypto");
const { spawn, spawnSync } = require("node:child_process");
const { once } = require("node:events");
const { setTimeout: delay } = require("node:timers/promises");

const backend = path.resolve(__dirname, "..");
const binary = path.join(
  backend,
  process.platform === "win32" ? "pocketbase.exe" : "pocketbase"
);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "uniexpress-phase11-"));
const flags = [
  "--dir=" + path.join(temp, "data"),
  "--hooksDir=" + path.join(temp, "hooks"),
  "--migrationsDir=" + path.join(backend, "pb_migrations"),
  "--automigrate=false",
];
let server;
let base;
let checks = 0;

function setup(...args) {
  const result = spawnSync(binary, [...args, ...flags], {
    cwd: backend,
    encoding: "utf8",
    windowsHide: true,
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
}

async function api(method, endpoint, token, body, status = 200) {
  const response = await fetch(base + "/api/" + endpoint, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: token } : {}),
    },
    body: body && JSON.stringify(body),
  });
  const data = await response.json();
  checks++;
  assert.equal(
    response.status,
    status,
    `${method} ${endpoint} ${data.message || ""}`
  );
  return data;
}

const records = (name, id) =>
  `collections/${name}/records${id ? "/" + id : ""}`;
const sync = "uniexpress/orders/sync-delivery";
const rate = (id) => `uniexpress/orders/${id}/rate`;
const cancel = (id) => `uniexpress/orders/${id}/cancel`;

async function main() {
  fs.cpSync(path.join(backend, "pb_hooks"), path.join(temp, "hooks"), {
    recursive: true,
  });
  setup("migrate", "up");
  const email = "phase11-" + randomUUID() + "@example.invalid";
  const password = randomUUID();
  setup("superuser", "create", email, password);
  const socket = net.createServer();
  await new Promise((resolve) => socket.listen(0, "127.0.0.1", resolve));
  const port = socket.address().port;
  await new Promise((resolve) => socket.close(resolve));
  base = "http://127.0.0.1:" + port;
  server = spawn(binary, ["serve", "--http=127.0.0.1:" + port, ...flags], {
    cwd: backend,
    windowsHide: true,
    stdio: ["ignore", "ignore", "inherit"],
  });
  let ready = false;
  for (let attempt = 0; attempt < 100 && !ready; attempt++) {
    try {
      ready = (await fetch(base + "/api/health")).ok;
    } catch {}
    if (!ready) await delay(50);
  }
  assert.ok(ready, "Disposable PocketBase did not start.");
  const login = (collection, identity) =>
    api("POST", `collections/${collection}/auth-with-password`, null, {
      identity,
      password,
    });
  const admin = (await login("_superusers", email)).token;

  async function createUser(suffix) {
    const identity = `phase11-${suffix.toLowerCase()}@ua.edu.lb`;
    const user = await api("POST", records("users"), null, {
      email: identity,
      password,
      passwordConfirm: password,
      name: "Demo Student",
      university_id: "P11-" + suffix,
      account_type: "student",
      faculty: "Demo",
      phone: "000",
    });
    return {
      ...user,
      email: identity,
      token: (await login("users", identity)).token,
    };
  }
  const owner = await createUser("AAA");
  const other = await createUser("BBB");
  process.env.EXPO_PUBLIC_POCKETBASE_URL = base;
  const auth = await import("../../frontend/src/services/authService.js");
  const service = await import("../../frontend/src/services/orderService.js");
  const catalogService =
    await import("../../frontend/src/services/catalogService.js");
  const pricing = await import("../../frontend/src/services/pricingService.js");
  const { filterOrders } = await import("../../frontend/src/utils/orders.js");
  const { formatCampusDateTime } =
    await import("../../frontend/src/utils/formatters.js");
  const { rebuildOrderItems } =
    await import("../../frontend/src/utils/reorder.js");
  await auth.login(owner.email, password);

  const seed = require("../seed/catalog.json");
  const campus = require("../seed/campus.json");
  const cafeteria = seed.stores[0];
  const printer = seed.stores.find((store) => store.category === "Printing");
  const sandwich = seed.products.find(
    (product) => product.name === "Cheese Sandwich"
  );
  const create = (collection, body) =>
    api("POST", records(collection), admin, body);
  const patch = (collection, id, body) =>
    api("PATCH", records(collection, id), admin, body);
  const newOrder = (overrides = {}) =>
    create("orders", {
      user: owner.id,
      store: cafeteria.id,
      room: "B-20",
      building: campus.buildings[0].id,
      slot: campus.delivery_slots[0].id,
      delivery_date: "2026-11-16",
      estimated_delivery_at: "2026-11-16T07:45:00.000Z",
      payment_method: "cash",
      status: "received",
      subtotal_cents: 250,
      delivery_fee_cents: 50,
      total_cents: 300,
      ...overrides,
    });
  const cancelled = await newOrder();
  assert.equal((await service.cancelOrder(cancelled.id)).status, "cancelled");
  const printOrder = await newOrder({ store: printer.id, status: "delivered" });
  const privateOrder = await newOrder({ user: other.id });
  const active = await newOrder();

  await api("POST", sync, null, { orderId: active.id }, 401);
  await api("POST", rate(active.id), null, { stars: 5 }, 401);
  await api("POST", sync, other.token, { orderId: active.id }, 404);
  await api("POST", rate(active.id), other.token, { stars: 5 }, 404);
  await api(
    "POST",
    sync,
    owner.token,
    { orderId: active.id, status: "delivered" },
    400
  );
  await api(
    "POST",
    sync,
    owner.token,
    { orderId: active.id, now: Date.now() + 30000 },
    400
  );
  await api(
    "PATCH",
    records("orders", active.id),
    owner.token,
    { status: "delivered" },
    403
  );
  await api(
    "POST",
    records("ratings"),
    owner.token,
    { order: active.id, stars: 5 },
    403
  );
  await assert.rejects(
    service.rateOrder(active.id, 5, ""),
    /once it has been delivered/
  );
  const initial = await service.syncDelivery(active.id);
  assert.equal(initial.status, "received");
  assert.equal(initial.courierName, "Nour");
  assert.equal((await service.syncDelivery(cancelled.id)).status, "cancelled");
  const detail = await service.getOrder(active.id);
  assert.equal(detail.expand.store.name, cafeteria.name);
  assert.match(formatCampusDateTime(detail.estimated_delivery_at), /09:45/);

  await create("order_items", {
    order: active.id,
    item_type: "product",
    product: sandwich.id,
    quantity: 2,
    name_snapshot: sandwich.name,
    selected_options_json: [],
    unit_price_cents: 125,
    line_total_cents: 250,
  });
  const printSpec = {
    documentName: "Lecture notes",
    pages: 10,
    copies: 2,
    color: "Color",
    sides: "Double-sided",
    binding: "Spiral",
  };
  await create("order_items", {
    order: printOrder.id,
    item_type: "printing",
    name_snapshot: printSpec.documentName,
    quantity: 1,
    printing_spec_json: printSpec,
    unit_price_cents: 10,
    line_total_cents: 10,
  });
  const hidden = await api(
    "GET",
    records("order_items") + "?filter=order%3D%27" + active.id + "%27",
    other.token
  );
  assert.equal(hidden.totalItems, 0);

  const now = new Date("2026-11-16T08:00:00Z");
  const lines = await service.getOrderItems(active.id);
  await patch("products", sandwich.id, { price_cents: 395 });
  const currentProduct = await catalogService.getProductById(sandwich.id);
  const products = new Map([[sandwich.id, currentProduct]]);
  const build = (items = lines, store = cafeteria.id) =>
    rebuildOrderItems(items, store, products, null, null, now);
  const [item] = build();
  assert.equal(item.unitPriceCents, 395);
  assert.equal(item.quantity, 2);
  assert.deepEqual(
    item.options.map((option) => option.id),
    ["medium"]
  );
  const selection = [
    { id: "large", label: "Large" },
    { id: "chips", label: "Side of chips" },
  ];
  const configuredLine = { ...lines[0], selected_options_json: selection };
  const [configuredItem] = build([configuredLine]);
  assert.equal(configuredItem.unitPriceCents, 495);
  assert.deepEqual(
    configuredItem.options.map(({ id, label }) => ({ id, label })),
    selection
  );
  await patch("order_items", lines[0].id, { selected_options_json: selection });
  assert.throws(() => build(lines, printer.id), /no longer be reordered/);
  assert.throws(
    () => build([{ ...lines[0], selected_options_json: ["extra"] }]),
    /no longer be reordered/
  );
  products.set(sandwich.id, {
    ...currentProduct,
    options_json: ["added option"],
  });
  assert.throws(() => build(), /options are unavailable/);
  products.set(sandwich.id, { ...currentProduct, in_stock: false });
  assert.throws(() => build(), /out of stock/);

  const printLines = await service.getOrderItems(printOrder.id);
  const printStore = await catalogService.getStoreById(printer.id);
  const policy = await pricing.getPrintingPolicy();
  const [print] = rebuildOrderItems(
    printLines,
    printer.id,
    products,
    printStore,
    { ...policy, color_page_cents: 30 },
    now
  );
  assert.equal(print.unitPriceCents, 750);
  assert.deepEqual(print.printSpec, printSpec);

  async function waitForStatus(expected) {
    const timeout = Date.now() + 30000;
    while (Date.now() < timeout) {
      const update = await service.syncDelivery(active.id);
      if (update.status === expected) return update;
      assert.notEqual(update.status, "cancelled");
      await delay(400);
    }
    assert.fail(`Order did not reach ${expected}`);
  }
  await waitForStatus("preparing");
  assert.equal((await service.getOrder(active.id)).status, "preparing");
  await assert.rejects(service.cancelOrder(active.id), /Only a received order/);
  await waitForStatus("on_the_way");
  const delivered = await waitForStatus("delivered");
  assert.ok(delivered.deliveredAt);
  assert.equal((await service.getOrder(active.id)).status, "delivered");

  await api("POST", rate(active.id), owner.token, { stars: 0 }, 400);
  await api("POST", rate(active.id), owner.token, { stars: 2.5 }, 400);
  await api("POST", rate(active.id), owner.token, { stars: 6 }, 400);
  await api(
    "POST",
    rate(active.id),
    owner.token,
    { stars: 5, comment: "x".repeat(1001) },
    400
  );
  assert.equal(await service.getOrderRating(active.id), null);
  const [saved, retried] = await Promise.all([
    service.rateOrder(active.id, 4, " Nice delivery "),
    service.rateOrder(active.id, 4, "Nice delivery"),
  ]);
  assert.deepEqual(saved, retried);
  assert.equal(
    (await service.getOrderRating(active.id)).comment,
    "Nice delivery"
  );
  await assert.rejects(
    service.rateOrder(active.id, 5, ""),
    /already has a rating/
  );
  assert.equal(
    (await api("GET", records("ratings"), other.token)).totalItems,
    0
  );
  await api(
    "PATCH",
    records("ratings", saved.id),
    owner.token,
    { stars: 5 },
    403
  );
  assert.equal(
    (await api("POST", rate(printOrder.id), owner.token, { stars: 5 })).comment,
    ""
  );
  const feed = await service.getMyOrders();
  assert.deepEqual(
    feed.find((order) => order.id === active.id).expand.order_items_via_order[0]
      .selected_options_json,
    selection
  );
  assert.deepEqual(
    filterOrders(feed, cafeteria.name, "Delivered").map((order) => order.id),
    [active.id]
  );
  assert.deepEqual(
    filterOrders(feed, "All stores", "Cancelled").map((order) => order.id),
    [cancelled.id]
  );
  assert.deepEqual(filterOrders(feed, printer.name, "Preparing"), []);
  assert.ok(!feed.some((order) => order.id === privateOrder.id));
  assert.equal(
    (await api("GET", records("orders", privateOrder.id), admin)).status,
    "received"
  );

  await auth.login(other.email, password);
  const otherFeed = await service.getMyOrders();
  assert.deepEqual(
    otherFeed.map((order) => order.id),
    [privateOrder.id]
  );
  assert.equal(otherFeed[0].status, "delivered");
  await api("POST", cancel(active.id), owner.token, {}, 400);
  assert.equal((await service.getOrderItems(active.id)).length, 0);
  console.log(
    `PASS: Phase 11 real-time demo transitions, ownership, locked writes, rating retries, history filters, and live reorder pricing (${checks} direct HTTP checks).`
  );
}

main()
  .catch((cause) => {
    console.error(cause);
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
