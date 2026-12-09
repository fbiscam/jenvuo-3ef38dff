/** A failed or stale hash claim must never reach on-chain verification. */
export async function claimPaymentHash(db: any, orderId: string, userId: string, hash: string) {
  const { data, error } = await db.from("payment_orders")
    .update({ tx_hash: hash, status: "verifying", submitted_at: new Date().toISOString() })
    .eq("id", orderId).eq("user_id", userId).in("status", ["pending", "needs_review"])
    .select("id").maybeSingle();
  if (error) return { ok: false as const, error: error.code === "23505" ? "This transaction ID has already been used." : "Could not save the transaction ID. Please retry." };
  if (!data) return { ok: false as const, error: "This payment is already being checked or has a final decision. Refresh its status." };
  return { ok: true as const };
}

/** Only the verifier that still owns this hash may mark the order for review. */
export async function markPaymentReview(db: any, orderId: string, hash: string, result?: unknown) {
  const patch = result === undefined ? { status: "needs_review" } : { status: "needs_review", auto_result: result };
  const { error } = await db.from("payment_orders").update(patch)
    .eq("id", orderId).eq("tx_hash", hash).eq("status", "verifying");
  if (error) throw new Error("Could not record verification. Refresh this payment or request manual review.");
}