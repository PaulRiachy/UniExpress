export const MAX_PRODUCT_QUANTITY = 99;

export function clampQuantity(value) {
  return Math.max(
    1,
    Math.min(
      MAX_PRODUCT_QUANTITY,
      Number.isFinite(value) ? Math.trunc(value) : 1
    )
  );
}

export function filterStores(stores, search, category) {
  const query = search.trim().toLowerCase();
  return stores.filter(
    (store) =>
      store.name.toLowerCase().includes(query) &&
      (!category || store.category === category)
  );
}

export function groupProducts(products, categories) {
  const groups = categories.map((category) => ({ ...category, products: [] }));
  for (const product of products) {
    let group = groups.find((item) => item.id === product.category);
    if (!group) {
      group = {
        id: product.category || "other",
        name: product.expand?.category?.name || "Other products",
        products: [],
      };
      groups.push(group);
    }
    group.products.push(product);
  }
  return groups.flatMap((group) =>
    group.products.length
      ? [
          { key: `category-${group.id}`, type: "category", name: group.name },
          ...group.products.map((product) => ({
            key: product.id,
            type: "product",
            product,
          })),
        ]
      : []
  );
}

export function getProductOptions(value) {
  const options = value ?? [];
  if (!Array.isArray(options)) return null;
  const ids = new Set();
  for (const option of options) {
    if (
      typeof option?.id !== "string" ||
      !/^[a-z0-9-]{1,32}$/.test(option.id) ||
      ids.has(option.id) ||
      typeof option.label !== "string" ||
      !option.label.trim() ||
      !["size", "extra"].includes(option.group) ||
      !Number.isSafeInteger(option.price_delta_cents)
    )
      return null;
    ids.add(option.id);
  }
  return options.length && !options.some((option) => option.group === "size")
    ? null
    : options;
}

export function defaultProductSize(options) {
  return (
    options?.find(
      (option) => option.group === "size" && option.id === "medium"
    ) ?? options?.find((option) => option.group === "size")
  );
}

export function resolveProductOptions(options, ids = []) {
  if (!options || !Array.isArray(ids) || new Set(ids).size !== ids.length)
    return null;
  const selected = ids.length
    ? options.filter((option) => ids.includes(option.id))
    : [];
  if (selected.length !== ids.length) return null;
  const size = defaultProductSize(options);
  if (!ids.length) return size ? [size] : [];
  const selectedSizes = selected.filter((option) => option.group === "size");
  if (selectedSizes.length !== 1) return null;
  return [
    ...selectedSizes,
    ...selected.filter((option) => option.group === "extra"),
  ];
}

export function getProductPrice(product, options) {
  if (
    !options ||
    !Number.isSafeInteger(product?.price_cents) ||
    product.price_cents < 0
  )
    return null;
  const price = options.reduce(
    (cents, option) => cents + option.price_delta_cents,
    product.price_cents
  );
  return Number.isSafeInteger(price) && price >= 0 ? price : null;
}

export function formatProductOptions(options) {
  return Array.isArray(options)
    ? options
        .map((option) => option?.label)
        .filter(Boolean)
        .join(" · ")
    : "";
}
