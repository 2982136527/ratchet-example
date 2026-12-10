export function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function invoiceTotal(items, taxRate = 0.08) {
  if (!Array.isArray(items)) throw new TypeError("items must be an array");
  const subtotal = items.reduce((sum, item) => sum + round2(item.price * item.qty), 0);
  return round2(subtotal * (1 + taxRate));
}
