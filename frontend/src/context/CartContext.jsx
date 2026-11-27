import { createContext, useRef, useState } from "react";
import { Alert } from "react-native";

import { getProductById, getStoreById } from "../services/catalogService.js";
import { getOrderItems } from "../services/orderService.js";
import { getPrintingPolicy } from "../services/pricingService.js";
import {
  changeProductQuantity,
  getLineTotal,
  getPrintedPages,
  makePrintItem,
  makeProductItem,
  saveCartItem,
} from "../utils/cart.js";
import { newRequestId } from "../utils/checkout.js";
import { rebuildOrderItems } from "../utils/reorder.js";

export const CartContext = createContext(null);

function confirmReplacement(currentStore, nextStore) {
  return new Promise((resolve) => {
    Alert.alert(
      "Replace your cart?",
      `Your cart contains items from ${currentStore}. Replace them with items from ${nextStore}?`,
      [
        { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
        {
          text: "Replace cart",
          style: "destructive",
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState([]);
  const currentItems = useRef(items);
  const awaitingConfirmation = useRef(false);
  const lastPrintId = useRef(0);
  const checkoutRequests = useRef(new Map());

  const updateItems = (nextItems) => {
    // Compare and apply against the latest cart even when React batches renders.
    currentItems.current = nextItems;
    setItems(nextItems);
  };

  const addItems = async (incoming, editing = false) => {
    const before = currentItems.current;
    const currentStore = before[0];
    const nextStore = incoming[0];
    const replacesStore =
      !editing && currentStore && currentStore.storeId !== nextStore.storeId;
    const updated = incoming.reduce(
      (cart, item) => saveCartItem(cart, item, editing),
      replacesStore ? [] : before
    );
    if (replacesStore) {
      if (awaitingConfirmation.current) return false;
      awaitingConfirmation.current = true;
      try {
        const confirmed = await confirmReplacement(
          currentStore.storeName,
          nextStore.storeName
        );
        if (!confirmed) return false;
        if (currentItems.current !== before) {
          throw new Error("Your cart changed. Try adding the item again.");
        }
      } finally {
        awaitingConfirmation.current = false;
      }
    }

    updateItems(updated);
    return true;
  };

  const addProduct = (product, quantity, options) =>
    addItems([makeProductItem(product, quantity, new Date(), options)]);

  const savePrintJob = (store, estimate, cartItemId) => {
    const id = cartItemId || `print-${++lastPrintId.current}`;
    return addItems([makePrintItem(store, estimate, id)], Boolean(cartItemId));
  };

  const reorder = async (orderId, storeId) => {
    const before = currentItems.current;
    const lines = await getOrderItems(orderId);
    const productIds = new Set(
      lines
        .filter((line) => line.item_type === "product")
        .map((line) => line.product)
    );
    const hasPrinting = lines.some((line) => line.item_type === "printing");
    const [products, store, policy] = await Promise.all([
      Promise.all(Array.from(productIds, getProductById)),
      hasPrinting ? getStoreById(storeId) : null,
      hasPrinting ? getPrintingPolicy() : null,
    ]);
    const byId = new Map(products.map((product) => [product.id, product]));
    const rebuilt = rebuildOrderItems(lines, storeId, byId, store, policy);
    if (currentItems.current !== before) {
      throw new Error("Your cart changed. Try reordering again.");
    }
    return addItems(
      rebuilt.map((item) =>
        item.type === "printing"
          ? { ...item, id: `print-${++lastPrintId.current}` }
          : item
      )
    );
  };

  const setQuantity = async (id, quantity) => {
    const item = currentItems.current.find((entry) => entry.id === id);
    if (!item || item.type !== "product") return;

    if (quantity <= item.quantity) {
      updateItems(changeProductQuantity(currentItems.current, id, quantity));
      return;
    }

    const product = await getProductById(item.productId);
    const updated = makeProductItem(
      product,
      quantity,
      new Date(),
      item.options?.map((option) => option.id)
    );
    if (
      updated.storeId !== item.storeId ||
      updated.id !== item.id ||
      !currentItems.current.includes(item)
    ) {
      throw new Error(
        "The cart or product changed. Try updating the quantity again."
      );
    }
    updateItems(
      currentItems.current.map((entry) => (entry === item ? updated : entry))
    );
  };

  const removeItem = (id) => {
    updateItems(currentItems.current.filter((item) => item.id !== id));
  };

  const checkoutRequestId = (input) => {
    const key = JSON.stringify(input);
    const requests = checkoutRequests.current;
    if (!requests.has(key)) requests.set(key, newRequestId());
    return requests.get(key);
  };

  const clearCart = () => {
    checkoutRequests.current.clear();
    updateItems([]);
  };

  const cart = {
    items,
    storeName: items[0]?.storeName,
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
    subtotalCents: items.reduce((total, item) => total + getLineTotal(item), 0),
    printedPages: getPrintedPages(items),
    addProduct,
    savePrintJob,
    reorder,
    setQuantity,
    removeItem,
    checkoutRequestId,
    clearCart,
  };

  return <CartContext.Provider value={cart}>{children}</CartContext.Provider>;
};
