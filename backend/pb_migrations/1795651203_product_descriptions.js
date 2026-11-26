migrate(
  (app) => {
    const products = [
      [
        "p00000000000001",
        "Cheese Sandwich",
        "Melted cheese between slices of toasted bread.",
      ],
      [
        "p00000000000002",
        "Chicken Sandwich",
        "A grilled chicken sandwich for a quick lunch.",
      ],
      [
        "p00000000000003",
        "Vegetable Wrap",
        "A soft tortilla filled with mixed vegetables.",
      ],
      [
        "p00000000000004",
        "Salad Bowl",
        "Mixed vegetables served in a ready-to-eat bowl.",
      ],
      ["p00000000000005", "Fruit Cup", "A cup of assorted bite-sized fruit."],
      [
        "p00000000000006",
        "Water",
        "Still drinking water to take between classes.",
      ],
      [
        "p00000000000007",
        "Juice",
        "Chilled fruit juice to go with a meal or snack.",
      ],
      ["p00000000000008", "Croissant", "A flaky, buttery pastry."],
      ["p00000000000009", "Espresso", "A concentrated shot of coffee."],
      ["p00000000000010", "Americano", "Espresso topped with hot water."],
      [
        "p00000000000011",
        "Latte",
        "Espresso with steamed milk and a light layer of foam.",
      ],
      [
        "p00000000000012",
        "Cappuccino",
        "Espresso and steamed milk topped with thick foam.",
      ],
      ["p00000000000013", "Tea", "A cup of hot brewed tea."],
      ["p00000000000014", "Hot Chocolate", "A warm chocolate drink."],
      ["p00000000000015", "Iced Coffee", "Chilled coffee served over ice."],
      ["p00000000000016", "Cookie", "A baked cookie with chocolate chips."],
      [
        "p00000000000017",
        "Notebook A5",
        "A bound notebook for class notes and everyday writing.",
        "Classic Notebook",
      ],
      [
        "p00000000000018",
        "Notebook A4",
        "A spiral-bound notebook with lined pages.",
        "Spiral Notebook",
      ],
      ["p00000000000019", "Blue Pen", "A ballpoint pen with blue ink."],
      [
        "p00000000000020",
        "Pencil",
        "A graphite pencil for writing and sketching.",
      ],
      ["p00000000000021", "Eraser", "An eraser for removing pencil marks."],
      [
        "p00000000000022",
        "Highlighter",
        "A marker for emphasizing key lines in your notes.",
      ],
      [
        "p00000000000023",
        "Folder",
        "A folder for keeping loose handouts together.",
      ],
      [
        "p00000000000024",
        "Sticky Notes",
        "Peel-and-stick notes for reminders and page markers.",
      ],
      [
        "p00000000000025",
        "Ruler",
        "A straight ruler for measuring and drawing lines.",
      ],
    ];
    for (const [id, name, description, displayName] of products) {
      const [product] = app.findRecordsByFilter(
        "products",
        "id = {:id} && name = {:name}",
        "",
        1,
        0,
        { id, name }
      );
      if (!product) continue;

      const currentDescription = product.getString("description");
      const fillDescription =
        !currentDescription || currentDescription === "Synthetic demo product.";
      const nameTaken =
        displayName &&
        app.findRecordsByFilter(
          "products",
          "store = {:store} && name = {:name}",
          "",
          1,
          0,
          { store: product.getString("store"), name: displayName }
        ).length > 0;
      if (fillDescription) product.set("description", description);
      if (displayName && !nameTaken) product.set("name", displayName);
      if (fillDescription || (displayName && !nameTaken)) app.save(product);
    }
  },
  () => {
    throw new Error(
      "Product descriptions are forward-only to preserve administrator edits."
    );
  }
);
