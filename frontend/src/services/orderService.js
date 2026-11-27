import pocketbase from "./pocketbase.js";
import { getCurrentUser } from "./authService.js";
import { serviceRequest } from "./serviceRequest.js";

function requireClient() {
  if (!getCurrentUser() || !pocketbase)
    throw new Error("Please sign in again.");
  return pocketbase;
}

export function checkout(input) {
  const client = requireClient();
  return serviceRequest(
    (options) =>
      client.send("/api/uniexpress/checkout", {
        ...options,
        method: "POST",
        body: input,
      }),
    { trustedMessage: true }
  );
}

export function getOrder(id) {
  const client = requireClient();
  return serviceRequest((options) =>
    client.collection("orders").getOne(id, {
      ...options,
      expand: "store,building,slot",
    })
  );
}

export async function getMyOrders() {
  const client = requireClient();
  await syncDelivery();
  return serviceRequest((options) =>
    client.collection("orders").getFullList({
      ...options,
      expand: "store,order_items_via_order",
      sort: "-created,-id",
    })
  );
}

export function getOrderItems(id) {
  const client = requireClient();
  return serviceRequest((options) =>
    client.collection("order_items").getFullList({
      ...options,
      filter: client.filter("order = {:id}", { id }),
      sort: "created,id",
    })
  );
}

export function syncDelivery(orderId = "") {
  const client = requireClient();
  return serviceRequest((options) =>
    client.send("/api/uniexpress/orders/sync-delivery", {
      ...options,
      method: "POST",
      body: { orderId },
    })
  );
}

export async function getOrderRating(id) {
  const client = requireClient();
  const { items } = await serviceRequest((options) =>
    client.collection("ratings").getList(1, 1, {
      ...options,
      filter: client.filter("order = {:id}", { id }),
    })
  );
  return items[0] ?? null;
}

export function rateOrder(id, stars, comment) {
  const client = requireClient();
  return serviceRequest(
    (options) =>
      client.send(`/api/uniexpress/orders/${encodeURIComponent(id)}/rate`, {
        ...options,
        method: "POST",
        body: { stars, comment },
      }),
    { trustedMessage: true }
  );
}

export function cancelOrder(id) {
  const client = requireClient();
  return serviceRequest(
    (options) =>
      client.send(`/api/uniexpress/orders/${encodeURIComponent(id)}/cancel`, {
        ...options,
        method: "POST",
      }),
    { trustedMessage: true }
  );
}
