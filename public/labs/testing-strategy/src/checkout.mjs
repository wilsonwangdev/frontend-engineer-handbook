import { payableCents } from "./discount.mjs";

const button = document.querySelector("button");
const total = document.querySelector("output");
const subtotalCents = 10_000;

button.addEventListener("click", () => {
  total.textContent = "应付 ¥" + (payableCents(subtotalCents) / 100).toFixed(2);
});
