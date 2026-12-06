import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { isPurchasePromo, purchasePromoQuote } from "./purchase-promos";

export async function quotePlanPurchase(userId: string, planId: string, rawCode?: string | null) {
  const code = rawCode?.trim().toUpperCase() ?? "";
  if (!code || !isPurchasePromo(code)) return purchasePromoQuote({ planId, code, promo: null, hasPaidPurchase: false, alreadyClaimed: false });
  const [offer, paid, claimed] = await Promise.all([
    supabaseAdmin.from("purchase_promotions").select("*").eq("code", code).maybeSingle(),
    supabaseAdmin.from("payment_orders").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("status", "approved").not("target_plan_id", "is", null),
    supabaseAdmin.from("purchase_promo_claims").select("order_id", { count: "exact", head: true }).eq("user_id", userId).eq("code", code),
  ]);
  if (offer.error || paid.error || claimed.error) throw new Error("Purchase offers are temporarily unavailable.");
  return purchasePromoQuote({ planId, code, promo: offer.data ? { ...offer.data, discount_pct: Number(offer.data.discount_pct) } : null, hasPaidPurchase: (paid.count ?? 0) > 0, alreadyClaimed: (claimed.count ?? 0) > 0 });
}

/** The database serializes claims per account before any plan/credit mutation. Same-order retries are safe. */
export async function claimPurchasePromo(orderId: string) {
  const { error } = await supabaseAdmin.rpc("claim_purchase_promo", { _order_id: orderId });
  if (error) throw new Error("This purchase offer could not be confirmed. The payment needs manual review before activation.");
}