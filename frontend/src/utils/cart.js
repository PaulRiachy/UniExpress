import {
  MAX_PRODUCT_QUANTITY,
  getProductOptions,
  getProductPrice,
  resolveProductOptions,
} from "./catalog.js";
import { getStoreStatus } from "./campusTime.js";
import { MAX_PRINT_PAGES } from "./calculations.js";

export function makeProductItem(product, quantity, now, optionIds = []) {
  const store = product?.expand?.store;
  if (!product?.is_active || !product.in_stock) {
    throw new Error("This product is out of stock or unavailable.");
  }
  if (!getStoreStatus(store, now).isOpen)
    throw new Error("This store is closed.");
  const options = resolveProductOptions(
    getProductOptions(product.options_json),
    optionIds
  );
  if (!options) {
    throw new Error("Product options are unavailable.");
  }
  const unitPriceCents = getProductPrice(product, options);
  if (unitPriceCents === null) {
    throw new Error("The product price is unavailable.");
  }
  validateQuantity(quantity);
  const variant = options
    .map((option) => option.id)
    .sort()
    .join("+");
  return {
    id: `product-${product.id}${variant ? `-${variant}` : ""}`,
    type: "product",
    storeId: store.id,
    storeName: store.name,
    productId: product.id,
    name: product.name,
    image: product.image,
    quantity,
    unitPriceCents,
    options,
  };
}

export function makePrintItem(store, estimate, id, now) {
  if (store?.category !== "Printing" || !getStoreStatus(store, now).isOpen) {
    throw new Error("The Printing Office is unavailable for ordering.");
  }
  if (
    Object.keys(estimate.fieldErrors).length ||
    !Number.isSafeInteger(estimate.totalCents)
  ) {
    throw new Error("Enter a valid print job with an available price.");
  }
  return {
    id,
    type: "printing",
    storeId: store.id,
    storeName: store.name,
    name: estimate.spec.documentName,
    printSpec: estimate.spec,
    pageCount: estimate.pageCount,
    quantity: 1,
    unitPriceCents: estimate.totalCents,
  };
}

function validateQuantity(quantity) {
  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > MAX_PRODUCT_QUANTITY
  ) {
    throw new Error(`Choose a quantity from 1 to ${MAX_PRODUCT_QUANTITY}.`);
  }
}

export function getPrintedPages(items) {
  return items.reduce((total, item) => total + (item.pageCount ?? 0), 0);
}

export function getLineTotal(item) {
  return item.unitPriceCents * item.quantity;
}

export function saveCartItem(items, item, editing = false) {
  const previous = items.find((entry) => entry.id === item.id);
  if (editing && (!previous || previous.type !== "printing")) {
    throw new Error("This print job is no longer in your cart.");
  }
  if (items.length && items[0].storeId !== item.storeId) {
    throw new Error("Your cart can contain items from only one store.");
  }

  const quantity =
    item.type === "product" ? (previous?.quantity ?? 0) + item.quantity : 1;
  validateQuantity(quantity);
  const updated = { ...item, quantity };
  const nextItems = previous
    ? items.map((entry) => (entry.id === item.id ? updated : entry))
    : [...items, updated];

  if (getPrintedPages(nextItems) > MAX_PRINT_PAGES) {
    throw new Error(
      `All print jobs together cannot exceed ${MAX_PRINT_PAGES} pages per order.`
    );
  }
  return nextItems;
}

export function changeProductQuantity(items, id, quantity) {
  validateQuantity(quantity);
  return items.map((item) =>
    item.id === id && item.type === "product" ? { ...item, quantity } : item
  );
}
