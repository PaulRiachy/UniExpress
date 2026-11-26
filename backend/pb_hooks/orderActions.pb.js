routerAdd(
  "POST",
  "/api/uniexpress/orders/sync-delivery",
  (e) => {
    const { syncDelivery } = require(__hooks + "/orderActions.js");
    return e.json(200, syncDelivery(e.app, e.auth.id, e.requestInfo().body));
  },
  $apis.requireAuth("users")
);

routerAdd(
  "POST",
  "/api/uniexpress/orders/{id}/rate",
  (e) => {
    const { rateOrder } = require(__hooks + "/orderActions.js");
    return e.json(
      200,
      rateOrder(
        e.app,
        e.auth.id,
        e.request.pathValue("id"),
        e.requestInfo().body
      )
    );
  },
  $apis.requireAuth("users")
);
