routerAdd(
  "POST",
  "/api/uniexpress/checkout",
  (e) => {
    const checkout = require(__hooks + "/checkout.js");
    const result = checkout.placeOrder(e.app, e.auth.id, e.requestInfo().body);
    return e.json(200, result);
  },
  $apis.requireAuth("users")
);

routerAdd(
  "POST",
  "/api/uniexpress/orders/{id}/cancel",
  (e) => {
    const checkout = require(__hooks + "/checkout.js");
    const result = checkout.cancelOrder(
      e.app,
      e.auth.id,
      e.request.pathValue("id")
    );
    return e.json(200, result);
  },
  $apis.requireAuth("users")
);

routerAdd(
  "POST",
  "/api/uniexpress/wallet/demo-topup",
  (e) => {
    const { topUp } = require(__hooks + "/wallet.js");
    const result = topUp(e.app, e.auth.id, e.requestInfo().body);
    return e.json(200, result);
  },
  $apis.requireAuth("users")
);
