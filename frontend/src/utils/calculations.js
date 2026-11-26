export const MAX_PRINT_PAGES = 200;
export const printOptions = {
  color: ["Black & white", "Color"],
  sides: ["Single-sided", "Double-sided"],
  binding: ["None", "Staple", "Spiral"],
};

function readPositiveInteger(value) {
  const text = String(value ?? "").trim();
  if (!/^\d+$/.test(text)) return null;
  const count = Number(text);
  return Number.isSafeInteger(count) && count > 0 ? count : null;
}

export function estimatePrintJob(values, policy) {
  const pages = readPositiveInteger(values.pages);
  const copies = readPositiveInteger(values.copies);
  const documentName = values.documentName?.trim() || "";
  const fieldErrors = {};

  if (!documentName) fieldErrors.documentName = "Enter a document name.";
  if (pages === null) fieldErrors.pages = "Enter a positive whole page count.";
  if (copies === null)
    fieldErrors.copies = "Enter a positive whole copy count.";
  for (const [field, options] of Object.entries(printOptions)) {
    if (!options.includes(values[field]))
      fieldErrors[field] = "Choose an option.";
  }

  const pageCount = pages && copies ? pages * copies : null;
  if (pageCount > MAX_PRINT_PAGES) {
    fieldErrors.copies = `Pages × copies cannot exceed ${MAX_PRINT_PAGES} per order.`;
  }
  const estimateBlocked = Object.keys(fieldErrors).some(
    (key) => key !== "documentName"
  );
  if (!policy || estimateBlocked)
    return { fieldErrors, pageCount, totalCents: null };

  const pagePrice =
    values.color === "Color" ? policy.color_page_cents : policy.bw_page_cents;
  let bindingPrice = 0;
  if (values.binding === "Spiral") bindingPrice = policy.spiral_binding_cents;
  if (values.binding === "Staple") bindingPrice = policy.staple_fee_cents;

  // Both sides are priced per printed page. Binding is charged once per job.
  return {
    fieldErrors,
    pageCount,
    totalCents: pageCount * pagePrice + bindingPrice,
    spec: {
      documentName,
      pages,
      copies,
      color: values.color,
      sides: values.sides,
      binding: values.binding,
    },
  };
}
