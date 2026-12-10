export function payableCents(subtotalCents) {
  const minimumCents = 10_000;
  const discountCents = 1_000;
  return subtotalCents >= minimumCents ? subtotalCents - discountCents : subtotalCents;
}
