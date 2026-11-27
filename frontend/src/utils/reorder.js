import { estimatePrintJob } from "./calculations.js";
import { makePrintItem, makeProductItem } from "./cart.js";

export function rebuildOrderItems(
  lines,
  storeId,
  products,
  printStore,
  policy,
  now = new Date()
) {
  if (!lines.length) throw new Error("There are no items to reorder.");
  return lines.map((line) => {
    let item;
    const options = line.selected_options_json ?? [];
    if (
      line.item_type === "product" &&
      Array.isArray(options) &&
      options.every((option) => typeof option?.id === "string")
    ) {
      item = makeProductItem(
        products.get(line.product),
        line.quantity,
        now,
        options.map((option) => option.id)
      );
    }
    if (
      line.item_type === "printing" &&
      line.quantity === 1 &&
      typeof line.printing_spec_json?.documentName === "string" &&
      line.printing_spec_json.documentName.trim().length <= 120
    ) {
      const estimate = estimatePrintJob(line.printing_spec_json, policy);
      item = makePrintItem(printStore, estimate, line.id, now);
    }
    if (!item || item.storeId !== storeId) {
      throw new Error(
        `${line.name_snapshot} can no longer be reordered from this store.`
      );
    }
    return item;
  });
}
