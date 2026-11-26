export const orderStatuses = {
  received: "Received",
  preparing: "Preparing",
  on_the_way: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const deliverySteps = [
  "received",
  "preparing",
  "on_the_way",
  "delivered",
];

export function filterOrders(orders, store, status) {
  return orders.filter((order) => {
    const storeMatches =
      store === "All stores" || order.expand?.store?.name === store;
    const statusMatches =
      status === "All statuses" || orderStatuses[order.status] === status;
    return storeMatches && statusMatches;
  });
}
