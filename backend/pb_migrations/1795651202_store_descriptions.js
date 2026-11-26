migrate(
  (app) => {
    const storeDescriptions = [
      [
        "s00000000000001",
        "Cafeteria",
        "Sandwiches, wraps, salads and quick snacks for breaks between classes.",
      ],
      [
        "s00000000000002",
        "Coffee Corner",
        "Espresso, coffee, tea and cookies for a quick campus break.",
      ],
      [
        "s00000000000003",
        "Bookstore & Stationery",
        "Notebooks, pens and everyday stationery for classes and labs.",
      ],
      [
        "s00000000000004",
        "Printing Office",
        "Set up a print job with options for color, double-sided pages and binding.",
      ],
    ];
    for (const [id, name, description] of storeDescriptions) {
      const [store] = app.findRecordsByFilter(
        "stores",
        "id = {:id} && name = {:name} && (description = '' || description = 'Synthetic campus demo service.')",
        "",
        1,
        0,
        { id, name }
      );
      if (store) {
        store.set("description", description);
        app.save(store);
      }
    }
  },
  () => {
    throw new Error(
      "Store descriptions are forward-only to preserve administrator edits."
    );
  }
);
