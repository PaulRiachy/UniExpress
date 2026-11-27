// Exercise the frontend cart and estimates with the same policy as the demo seed.
const assert = require("node:assert/strict");
const {
  pricing_rules: [policy],
} = require("../seed/pricing.json");
const {
  stores,
  products,
  store_hours: hours,
} = require("../seed/catalog.json");
const [photo] = require("../seed/product-photos.json");

async function main() {
  const { checkoutItems, getDeliveryFee } =
    await import("../../frontend/src/utils/checkout.js");
  const { estimatePrintJob } =
    await import("../../frontend/src/utils/calculations.js");
  const {
    makeProductItem,
    makePrintItem,
    saveCartItem,
    changeProductQuantity,
    getLineTotal,
    getPrintedPages,
  } = await import("../../frontend/src/utils/cart.js");
  const open = new Date("2026-11-25T08:00:00Z");
  const closed = new Date("2026-11-25T21:00:00Z");
  const withHours = (store) => ({
    ...store,
    hours: hours.filter((row) => row.store === store.id),
  });
  const expandStore = (product) => ({
    ...product,
    expand: {
      store: withHours(stores.find((store) => store.id === product.store)),
    },
  });
  const cafeteria = expandStore({ ...products[0], image: photo.image });
  const coffee = expandStore(
    products.find(
      (product) => product.store !== cafeteria.store && product.in_stock
    )
  );
  const outOfStock = expandStore(products.find((product) => !product.in_stock));
  const printOffice = withHours(
    stores.find((store) => store.category === "Printing")
  );

  const item = makeProductItem(cafeteria, 2, open);
  assert.equal(item.storeId, cafeteria.store);
  assert.equal(item.image, photo.image);
  assert.equal(getLineTotal(item), cafeteria.price_cents * 2);
  assert.throws(() => makeProductItem(outOfStock, 1, open), /stock/);
  assert.throws(() => makeProductItem(cafeteria, 1, closed), /closed/);
  assert.throws(
    () => makeProductItem({ ...cafeteria, options_json: [{}] }, 1, open),
    /options/
  );
  for (const quantity of [0, -1, 1.5, 100]) {
    assert.throws(() => makeProductItem(cafeteria, quantity, open), /quantity/);
  }
  const cart = saveCartItem([], item);
  const merged = saveCartItem(
    cart,
    makeProductItem({ ...cafeteria, price_cents: 350 }, 3, open)
  );
  assert.equal(merged.length, 1);
  assert.equal(merged[0].quantity, 5);
  assert.equal(merged[0].image, photo.image);
  assert.equal(getLineTotal(merged[0]), 1750);
  assert.equal(cart[0].quantity, 2);
  assert.throws(
    () => saveCartItem(cart, makeProductItem(cafeteria, 98, open)),
    /quantity/
  );
  assert.throws(
    () => saveCartItem(cart, makeProductItem(coffee, 1, open)),
    /one store/
  );
  const adjusted = changeProductQuantity(merged, item.id, 1);
  assert.equal(getLineTotal(adjusted[0]), 350);
  assert.throws(() => changeProductQuantity(cart, item.id, 0), /quantity/);

  const configured = {
    ...cafeteria,
    options_json: [
      { id: "medium", label: "Medium", group: "size", price_delta_cents: 0 },
      { id: "large", label: "Large", group: "size", price_delta_cents: 50 },
      {
        id: "chips",
        label: "Side of chips",
        group: "extra",
        price_delta_cents: 50,
      },
    ],
  };
  const medium = makeProductItem(configured, 1, open);
  const large = makeProductItem(configured, 2, open, ["chips", "large"]);
  assert.deepEqual(
    medium.options.map((option) => option.id),
    ["medium"]
  );
  assert.equal(large.unitPriceCents, configured.price_cents + 100);
  const variants = saveCartItem([medium], large);
  assert.equal(variants.length, 2);
  const combined = saveCartItem(
    variants,
    makeProductItem(configured, 1, open, ["large", "chips"])
  );
  assert.deepEqual(
    combined.map((entry) => entry.quantity),
    [1, 3]
  );
  assert.deepEqual(checkoutItems(combined)[1], {
    type: "product",
    productId: configured.id,
    quantity: 3,
    options: ["large", "chips"],
  });
  assert.throws(
    () => makeProductItem(configured, 1, open, ["chips"]),
    /options/
  );
  assert.deepEqual(
    [999, 1000, 1001].map((cents) => getDeliveryFee(cents, policy)),
    [50, 50, 0]
  );

  const values = {
    documentName: "  Lecture notes.pdf  ",
    pages: "10",
    copies: "2",
    color: "Black & white",
    sides: "Single-sided",
    binding: "None",
  };
  const blackAndWhite = estimatePrintJob(values, policy);
  assert.equal(blackAndWhite.totalCents, 100);
  assert.equal(blackAndWhite.pageCount, 20);
  assert.equal(blackAndWhite.spec.documentName, "Lecture notes.pdf");
  assert.equal(
    estimatePrintJob({ ...values, sides: "Double-sided" }, policy).totalCents,
    100
  );
  assert.equal(
    estimatePrintJob({ ...values, color: "Color", binding: "Spiral" }, policy)
      .totalCents,
    650
  );
  assert.equal(
    estimatePrintJob({ ...values, binding: "Staple" }, policy).totalCents,
    100
  );
  assert.equal(estimatePrintJob(values, null).totalCents, null);
  for (const invalid of ["", "0", "-1", "1.5", "1e2", "9007199254740993"]) {
    for (const field of ["pages", "copies"]) {
      const result = estimatePrintJob({ ...values, [field]: invalid }, policy);
      assert.ok(result.fieldErrors[field]);
      assert.equal(result.totalCents, null);
    }
  }
  assert.ok(
    estimatePrintJob({ ...values, documentName: " " }, policy).fieldErrors
      .documentName
  );
  assert.ok(
    estimatePrintJob({ ...values, binding: "Wrong" }, policy).fieldErrors
      .binding
  );
  assert.ok(
    estimatePrintJob({ ...values, pages: "101" }, policy).fieldErrors.copies
  );
  assert.equal(
    estimatePrintJob({ ...values, pages: "100" }, policy).totalCents,
    1000
  );

  const printA = makePrintItem(printOffice, blackAndWhite, "print-1", open);
  const printB = makePrintItem(
    printOffice,
    estimatePrintJob({ ...values, pages: "90" }, policy),
    "print-2",
    open
  );
  assert.throws(
    () => makePrintItem(printOffice, blackAndWhite, "print-1", closed),
    /unavailable/
  );
  assert.throws(() => saveCartItem(cart, printA), /one store/);
  const printCart = saveCartItem(saveCartItem([], printA), printB);
  assert.equal(getPrintedPages(printCart), 200);
  assert.throws(
    () => saveCartItem(printCart, { ...printA, id: "print-3" }),
    /cannot exceed 200/
  );
  const edited = makePrintItem(
    printOffice,
    estimatePrintJob({ ...values, pages: "5" }, policy),
    printA.id,
    open
  );
  assert.equal(getPrintedPages(saveCartItem(printCart, edited, true)), 190);
  assert.throws(() => saveCartItem([], edited, true), /no longer/);
  assert.throws(
    () => saveCartItem(printCart, { ...printA, pageCount: 21 }, true),
    /cannot exceed 200/
  );
  assert.equal(getPrintedPages(printCart), 200);
  console.log(
    "PASS: product stock, store and quantity guards, merge/reprice, and integer-cent line totals."
  );
  console.log(
    "PASS: print validation, live policy estimates, duplex and binding, aggregate page cap, and print edits."
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
