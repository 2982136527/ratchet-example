import test from "node:test";
import assert from "node:assert/strict";
import { invoiceTotal } from "../src/invoice.js";

test("sums a single line", () => {
  assert.equal(invoiceTotal([{ price: 10, qty: 2 }], 0), 20);
});

test("applies tax", () => {
  assert.equal(invoiceTotal([{ price: 100, qty: 1 }], 0.08), 108);
});
