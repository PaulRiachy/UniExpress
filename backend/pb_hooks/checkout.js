const { validateSchedule } = require(__hooks + "/campusSchedule.js");
const {
  checkFields,
  matches,
  idPattern,
  requestPattern,
  positiveCount,
  findOne,
  findOwnedOrder,
  insert,
} = require(__hooks + "/request.js");
const { findWallet, recordChange } = require(__hooks + "/wallet.js");

const MAX_PAGES = 200;
const MAX_LINES = 250;
const MAX_TOTAL_CENTS = 100000000;
const optionIdPattern = /^[a-z0-9-]{1,32}$/;

function normalizePrint(spec) {
  checkFields(spec, [
    "documentName",
    "pages",
    "copies",
    "color",
    "sides",
    "binding",
  ]);
  const { pages, copies, color, sides, binding } = spec;
  const documentName =
    typeof spec.documentName === "string" ? spec.documentName.trim() : "";
  if (
    !documentName ||
    Array.from(documentName).length > 120 ||
    !positiveCount(pages, MAX_PAGES) ||
    !positiveCount(copies, MAX_PAGES) ||
    !["Black & white", "Color"].includes(color) ||
    !["Single-sided", "Double-sided"].includes(sides) ||
    !["None", "Staple", "Spiral"].includes(binding)
  ) {
    throw new BadRequestError(
      "Check the document name, page and copy counts, and print options."
    );
  }
  return { documentName, pages, copies, color, sides, binding };
}

function normalizeOrder(body) {
  checkFields(body, [
    "storeId",
    "items",
    "buildingId",
    "room",
    "slotId",
    "deliveryDate",
    "paymentMethod",
    "requestId",
  ]);
  const {
    storeId,
    buildingId,
    slotId,
    deliveryDate,
    paymentMethod,
    requestId,
  } = body;
  if (
    ![storeId, buildingId, slotId].every((id) => matches(id, idPattern)) ||
    !matches(deliveryDate, /^\d{4}-\d{2}-\d{2}$/) ||
    !["wallet", "cash"].includes(paymentMethod) ||
    !matches(requestId, requestPattern)
  ) {
    throw new BadRequestError(
      "Choose a valid building, class break, and payment method."
    );
  }
  const room = typeof body.room === "string" ? body.room.trim() : "";
  if (!room || Array.from(room).length > 32 || /[\x00-\x1f\x7f]/.test(room)) {
    throw new BadRequestError("Enter a room number of up to 32 characters.");
  }
  if (
    !Array.isArray(body.items) ||
    !positiveCount(body.items.length, MAX_LINES)
  ) {
    throw new BadRequestError(
      "Checkout requires between 1 and 250 cart lines."
    );
  }
  let printedPages = 0;
  const items = body.items.map((item) => {
    if (item?.type === "printing") {
      checkFields(item, ["type", "printSpec"]);
      const printSpec = normalizePrint(item.printSpec);
      printedPages += printSpec.pages * printSpec.copies;
      return { type: "printing", printSpec };
    }
    checkFields(item, ["type", "productId", "quantity", "options"]);
    const { type, productId, quantity, options } = item;
    if (
      type !== "product" ||
      !matches(productId, idPattern) ||
      !positiveCount(quantity, 99) ||
      !Array.isArray(options) ||
      !options.every((option) => matches(option, optionIdPattern)) ||
      new Set(options).size !== options.length
    ) {
      throw new BadRequestError("Check your product quantities and options.");
    }
    const sortedOptions = [...options].sort();
    return { type, productId, quantity, options: sortedOptions };
  });
  if (printedPages > MAX_PAGES)
    throw new BadRequestError(
      "All print jobs together must fit within 200 pages."
    );
  return {
    storeId,
    items,
    buildingId,
    room,
    slotId,
    deliveryDate,
    paymentMethod,
  };
}

function activeRecord(app, collection, id, message) {
  const record = findOne(app, collection, "id = {:id} && is_active = true", {
    id,
  });
  if (!record) throw new BadRequestError(message);
  return record;
}

function selectProductOptions(product, ids) {
  const options = JSON.parse(product.getString("options_json") || "null") ?? [];
  if (
    !Array.isArray(options) ||
    !options.every(
      (option) =>
        option &&
        matches(option.id, optionIdPattern) &&
        typeof option.label === "string" &&
        option.label.trim() &&
        ["size", "extra"].includes(option.group) &&
        Number.isSafeInteger(option.price_delta_cents)
    ) ||
    new Set(options.map((option) => option.id)).size !== options.length
  ) {
    throw new BadRequestError(
      "Product options are unavailable. Update your cart."
    );
  }
  const sizes = options.filter((option) => option.group === "size");
  if (!ids.length && !options.length) return [];
  // Orders from older clients use the base size when no choices were sent.
  const selected = ids.length
    ? options.filter((option) => ids.includes(option.id))
    : [sizes.find((option) => option.id === "medium") ?? sizes[0]].filter(
        Boolean
      );
  const selectedSizes = selected.filter((option) => option.group === "size");
  if (
    (ids.length && selected.length !== ids.length) ||
    selectedSizes.length !== 1
  ) {
    throw new BadRequestError(
      "Choose available product options with one size."
    );
  }
  return [
    ...selectedSizes,
    ...selected.filter((option) => option.group === "extra"),
  ];
}

function priceItem(app, store, policy, item) {
  if (item.type === "printing") {
    if (
      store.getString("category") !== "Printing" ||
      policy.getString("duplex_policy") !== "per_page_no_surcharge"
    ) {
      throw new BadRequestError("Printing is unavailable for this order.");
    }
    const spec = item.printSpec;
    const pageRate = policy.getInt(
      spec.color === "Color" ? "color_page_cents" : "bw_page_cents"
    );
    let binding = 0;
    if (spec.binding === "Spiral")
      binding = policy.getInt("spiral_binding_cents");
    if (spec.binding === "Staple") binding = policy.getInt("staple_fee_cents");
    const price = spec.pages * spec.copies * pageRate + binding;
    return {
      item_type: "printing",
      name_snapshot: spec.documentName,
      quantity: 1,
      printing_spec_json: spec,
      unit_price_cents: price,
      line_total_cents: price,
    };
  }
  const product = activeRecord(
    app,
    "products",
    item.productId,
    "A product is unavailable. Update your cart."
  );
  if (product.getString("store") !== store.id)
    throw new BadRequestError("All items must be from the same store.");
  if (!product.getBool("in_stock")) {
    throw new BadRequestError(
      product.getString("name") + " is out of stock. Update your cart."
    );
  }
  const options = selectProductOptions(product, item.options);
  const price = options.reduce(
    (cents, option) => cents + option.price_delta_cents,
    product.getInt("price_cents")
  );
  if (
    !Number.isSafeInteger(price) ||
    price < 0 ||
    price * item.quantity > MAX_TOTAL_CENTS
  ) {
    throw new BadRequestError("The selected product price is unavailable.");
  }
  return {
    item_type: "product",
    product: product.id,
    name_snapshot: product.getString("name"),
    quantity: item.quantity,
    selected_options_json: options.map(({ id, label }) => ({ id, label })),
    unit_price_cents: price,
    line_total_cents: price * item.quantity,
  };
}

function orderResult(order) {
  return {
    orderId: order.id,
    totalCents: order.getInt("total_cents"),
    status: order.getString("status"),
  };
}

function placeOrder(app, user, body) {
  const input = normalizeOrder(body);
  const requestId = body.requestId;
  const requestHash = $security.sha256(JSON.stringify(input));
  let result;
  app.runInTransaction((tx) => {
    const prior = findOne(
      tx,
      "orders",
      "user = {:user} && checkout_request_id = {:requestId}",
      { user, requestId }
    );
    if (prior) {
      if (prior.getString("checkout_request_hash") !== requestHash) {
        throw new BadRequestError(
          "That checkout request was already used for different order details."
        );
      }
      result = orderResult(prior);
      return;
    }
    const store = activeRecord(
      tx,
      "stores",
      input.storeId,
      "This store is unavailable."
    );
    activeRecord(
      tx,
      "buildings",
      input.buildingId,
      "Choose an available campus building."
    );
    const slot = activeRecord(
      tx,
      "delivery_slots",
      input.slotId,
      "Choose an available class break."
    );
    const deliveryAt = validateSchedule(
      tx,
      store,
      slot,
      input.deliveryDate,
      Date.now()
    );
    const policy = findOne(tx, "pricing_rules", "is_active = true");
    if (!policy || policy.getInt("minimum_order_cents") < 1) {
      throw new BadRequestError("Checkout pricing is unavailable.");
    }
    const lines = input.items.map((item) => priceItem(tx, store, policy, item));
    const variants = new Set();
    for (const line of lines) {
      if (line.item_type !== "product") continue;
      const variant = JSON.stringify([
        line.product,
        line.selected_options_json.map((option) => option.id),
      ]);
      if (variants.has(variant)) {
        throw new BadRequestError(
          "Combine matching product options on one cart line."
        );
      }
      variants.add(variant);
    }
    const subtotal = lines.reduce(
      (sum, line) => sum + line.line_total_cents,
      0
    );
    const minimum = policy.getInt("minimum_order_cents");
    if (subtotal < minimum) {
      throw new BadRequestError(
        "The minimum order subtotal is $" +
          (minimum / 100).toFixed(2) +
          ". Add items to your cart."
      );
    }
    const fee =
      subtotal <= policy.getInt("free_delivery_threshold_cents")
        ? policy.getInt("delivery_fee_cents")
        : 0;
    const total = subtotal + fee;
    if (total > MAX_TOTAL_CENTS)
      throw new BadRequestError(
        "The order total is too high. Reduce your cart."
      );

    const wallet =
      input.paymentMethod === "wallet" ? findWallet(tx, user) : null;
    if (
      input.paymentMethod === "wallet" &&
      (!wallet || wallet.getInt("balance_cents") < total)
    ) {
      throw new BadRequestError(
        "Insufficient wallet balance. Add funds or choose cash."
      );
    }
    const order = insert(tx, "orders", {
      user,
      store: store.id,
      building: input.buildingId,
      room: input.room,
      slot: slot.id,
      delivery_date: input.deliveryDate,
      estimated_delivery_at: deliveryAt,
      payment_method: input.paymentMethod,
      status: "received",
      subtotal_cents: subtotal,
      delivery_fee_cents: fee,
      total_cents: total,
      checkout_request_id: requestId,
      checkout_request_hash: requestHash,
    });
    for (const line of lines)
      insert(tx, "order_items", { ...line, order: order.id });
    if (wallet) recordChange(tx, wallet, user, "payment", total, order.id);
    result = orderResult(order);
  });
  return result;
}

function cancelOrder(app, user, id) {
  let result;
  app.runInTransaction((tx) => {
    const order = findOwnedOrder(tx, user, id);
    const status = order.getString("status");
    if (status === "cancelled") {
      result = orderResult(order);
      return;
    }
    if (status !== "received")
      throw new BadRequestError("Only a received order can be cancelled.");

    if (order.getString("payment_method") === "wallet") {
      const wallet = findWallet(tx, user);
      const payment = findOne(
        tx,
        "wallet_transactions",
        "order = {:id} && user = {:user} && kind = 'payment'",
        { id, user }
      );
      const total = order.getInt("total_cents");
      if (
        !wallet ||
        !payment ||
        payment.getString("wallet") !== wallet.id ||
        payment.getInt("amount_cents") !== total ||
        total <= 0
      ) {
        throw new BadRequestError(
          "The original wallet payment could not be verified. Refresh your order and wallet."
        );
      }
      recordChange(tx, wallet, user, "refund", total, order.id);
    }
    order.set("status", "cancelled");
    order.set("cancelled_at", new Date().toISOString());
    tx.save(order);
    result = orderResult(order);
  });
  return result;
}

module.exports = { placeOrder, cancelOrder };
