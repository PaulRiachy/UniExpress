// Optional fields keep existing orders and wallet transactions valid.
migrate(
  (app) => {
    const orders = app.findCollectionByNameOrId("orders");
    orders.fields.add(
      new TextField({
        name: "checkout_request_id",
        max: 64,
        pattern: "^[A-Za-z0-9_-]{16,64}$",
        hidden: true,
      })
    );
    orders.fields.add(
      new TextField({
        name: "checkout_request_hash",
        max: 64,
        hidden: true,
      })
    );
    orders.addIndex(
      "idx_orders_checkout_request",
      true,
      "user, checkout_request_id",
      "checkout_request_id != ''"
    );
    app.save(orders);

    const transactions = app.findCollectionByNameOrId("wallet_transactions");
    transactions.fields.add(
      new TextField({
        name: "request_id",
        max: 64,
        pattern: "^[A-Za-z0-9_-]{16,64}$",
        hidden: true,
      })
    );
    transactions.addIndex(
      "idx_wallet_transactions_request",
      true,
      "user, kind, request_id",
      "request_id != ''"
    );
    app.save(transactions);
  },
  () => {
    throw new Error(
      "Phase 10 is forward-only. Restore a reviewed backup to preserve checkout and payment records."
    );
  }
);
