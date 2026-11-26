import pocketbase from "./pocketbase.js";
import { serviceRequest } from "./serviceRequest.js";

export async function getPricingPolicy() {
  if (!pocketbase) {
    throw new Error(
      "Campus services are not configured. Check the PocketBase connection."
    );
  }
  const { items } = await serviceRequest((options) =>
    pocketbase.collection("pricing_rules").getList(1, 1, {
      ...options,
      filter: "is_active = true",
    })
  );
  if (!items[0])
    throw new Error("Campus prices are unavailable. Please try again later.");
  return items[0];
}

export async function getPrintingPolicy() {
  const policy = await getPricingPolicy();
  const priceFields = [
    "bw_page_cents",
    "color_page_cents",
    "spiral_binding_cents",
    "staple_fee_cents",
  ];
  if (
    policy?.duplex_policy !== "per_page_no_surcharge" ||
    !priceFields.every(
      (field) => Number.isSafeInteger(policy[field]) && policy[field] >= 0
    )
  ) {
    throw new Error("Printing prices are unavailable. Please try again later.");
  }
  return policy;
}
