import { expect, test } from "vitest";
import { payableCents } from "../../src/discount.mjs";

test.each([
  [9_900, 9_900],
  [10_000, 9_000],
  [10_100, 9_100],
])("订单小计 %i 分时，应付 %i 分", (subtotal, expected) => {
  expect(payableCents(subtotal)).toBe(expected);
});
