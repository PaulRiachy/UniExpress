migrate(
  (app) => {
    const sizes = [
      { id: "small", label: "Small", group: "size", price_delta_cents: -25 },
      { id: "medium", label: "Medium", group: "size", price_delta_cents: 0 },
      { id: "large", label: "Large", group: "size", price_delta_cents: 50 },
    ];
    const extras = [
      {
        id: "chips",
        label: "Side of chips",
        group: "extra",
        price_delta_cents: 50,
      },
      {
        id: "side-salad",
        label: "Side salad",
        group: "extra",
        price_delta_cents: 75,
      },
    ];
    const stores = app.findRecordsByFilter(
      "stores",
      "category = 'Food' || category = 'Drinks'",
      "",
      0,
      0
    );
    for (const store of stores) {
      const options =
        store.getString("category") === "Food" ? [...sizes, ...extras] : sizes;
      const products = app.findRecordsByFilter(
        "products",
        "store = {:store}",
        "",
        0,
        0,
        { store: store.id }
      );
      for (const product of products) {
        const current = JSON.parse(product.getString("options_json") || "null");
        if (
          current === null ||
          (Array.isArray(current) && current.length === 0)
        ) {
          product.set("options_json", options);
          app.save(product);
        }
      }
    }
  },
  () => {
    throw new Error(
      "Product choices are forward-only to preserve catalog edits and order history."
    );
  }
);
