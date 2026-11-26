migrate(
  (app) => {
    const photos = require("./seed/product-photos.json");
    for (const { productId, name, image } of photos) {
      const [product] = app.findRecordsByFilter(
        "products",
        "id = {:productId} && name = {:name} && image = ''",
        "",
        1,
        0,
        { productId, name }
      );
      if (product) {
        product.set("image", image);
        app.save(product);
      }
    }
  },
  () => {
    throw new Error(
      "Catalog photo migration is forward-only to preserve administrator edits."
    );
  }
);
