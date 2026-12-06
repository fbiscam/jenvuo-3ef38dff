// Server-only core for crypto top-ups: deposit config, promo evaluation,
// on-chain verification and wallet crediting.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { NetworkId, PromoType, Quote } from "./shared";

const ADDRESS_SETTINGS_KEY = "crypto_deposit_addresses";

export type DepositAddresses = Record<NetworkId, string>;

export async function getDepositAddresses(): Promise<DepositAddresses> {
  const fallback: DepositAddresses = {
    trc20: process.env["CRYPTO_ADDR_TRC20"] ?? "",
    bep20: process.env["CRYPTO_ADDR_BEP20"] ?? "",
    erc20: process.env["CRYPTO_ADDR_ERC20"] ?? "",
  };
  const { data } = await supabaseAdmin
    .from("system_settings")
    .select("value")
    .eq("key", ADDRESS_SETTINGS_KEY)
    .maybeSingle();
  const v = (data?.value ?? {}) as Partial<DepositAddresses>;
  return {
    trc20: (v.trc20 || fallback.trc20 || "").trim(),
    bep20: (v.bep20 || fallback.bep20 || "").trim(),
    erc20: (v.erc20 || fallback.erc20 || "").trim(),
  };
}

export async function setDepositAddresses(next: Partial<DepositAddresses>) {
  const current = await getDepositAddresses();
  const merged = { ...current, ...next };
  await supabaseAdmin
    .from("system_settings")
    .upsert({ key: ADDRESS_SETTINGS_KEY, value: merged as never }, { onConflict: "key" });
  return merged;
}

export type PromoRow = {
  code: string;
  type: PromoType;
  value: number;
  min_topup_usd: number;
  max_bonus_usd: number | null;
  usage_limit: number | null;
  per_user_limit: number;
  used_count: number;
  expires_at: string | null;
  active: boolean;
  note: string | null;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export async function evaluatePromo(args: {
  userId: string;
  amountUsd: number;
  code?: string | null;
}): Promise<Quote> {
  const amountUsd = round2(Math.max(0, args.amountUsd));
  const base: Quote = {
    amountUsd,
    payUsd: amountUsd,
    creditUsd: amountUsd,
    bonusUsd: 0,
    promoCode: null,
    promoType: null,
    promoNote: null,
    error: null,
  };
  const code = (args.code ?? "").trim().toUpperCase();
  if (!code) return base;

  const { data: promo } = await supabaseAdmin
    .from("promo_codes")
    .select("*")
    .eq("code", code)
    .maybeSingle();
  const p = promo as PromoRow | null;
  if (!p || !p.active) return { ...base, error: "Invalid promo code." };
  if (p.expires_at && new Date(p.expires_at).getTime() < Date.now())
    return { ...base, error: "This promo code has expired." };
  if (p.usage_limit != null && p.used_count >= p.usage_limit)
    return { ...base, error: "This promo code has reached its limit." };

  const { count } = await supabaseAdmin
    .from("promo_redemptions")
    .select("id", { count: "exact", head: true })
    .eq("code", code)
    .eq("user_id", args.userId);
  if ((count ?? 0) >= p.per_user_limit)
    return { ...base, error: "You have already used this promo code." };

  if (p.type === "free") {
    return {
      ...base,
      payUsd: 0,
      creditUsd: round2(Number(p.value)),
      bonusUsd: round2(Number(p.value)),
      promoCode: code,
      promoType: "free",
      promoNote: p.note,
    };
  }

  if (amountUsd < Number(p.min_topup_usd))
    return { ...base, error: `Minimum top-up for this code is $${Number(p.min_topup_usd).toFixed(2)}.` };

  if (p.type === "percent") {
    let bonus = round2((amountUsd * Number(p.value)) / 100);
    if (p.max_bonus_usd != null) bonus = Math.min(bonus, Number(p.max_bonus_usd));
    return {
      ...base,
      bonusUsd: bonus,
      creditUsd: round2(amountUsd + bonus),
      promoCode: code,
      promoType: "percent",
      promoNote: p.note,
    };
  }

  if (p.type === "flat") {
    let bonus = round2(Number(p.value));
    if (p.max_bonus_usd != null) bonus = Math.min(bonus, Number(p.max_bonus_usd));
    return {
      ...base,
      bonusUsd: bonus,
      creditUsd: round2(amountUsd + bonus),
      promoCode: code,
      promoType: "flat",
      promoNote: p.note,
    };
  }

  // discount: pay less, receive full value
  const discount = round2(Math.min(amountUsd, (amountUsd * Number(p.value)) / 100));
  return {
    ...base,
    payUsd: round2(Math.max(0, amountUsd - discount)),
    creditUsd: amountUsd,
    bonusUsd: discount,
    promoCode: code,
    promoType: "discount",
    promoNote: p.note,
  };
}

export async function creditWallet(args: {
  userId: string;
  amount: number;
  reason: string;
  metadata?: Record<string, unknown>;
}): Promise<number | null> {
  const { data, error } = await supabaseAdmin.rpc("grant_credits", {
    _user_id: args.userId,
    _amount: args.amount,
    _reason: args.reason,
    _metadata: (args.metadata ?? {}) as never,
  });
  if (error) throw new Error(error.message);
  return data == null ? null : Number(data);
}

export async function bumpPromoUsage(code: string) {
  const { data } = await supabaseAdmin
    .from("promo_codes")
    .select("used_count")
    .eq("code", code)
    .maybeSingle();
  await supabaseAdmin
    .from("promo_codes")
    .update({ used_count: Number(data?.used_count ?? 0) + 1 })
    .eq("code", code);
}

/** Upgrade the user's plan to the best tier their paid amount covers, and end any trial. */
export async function applyPlanForPayment(userId: string, paidUsd: number, targetPlanId?: string | null, withBot = true) {
  // Prices come from plan-pricing.ts (with or without JX Bot, as the order was priced),
  // so the payment check matches the price they were shown.
  const { planPrice, PAID_PLAN_IDS } = await import("@/lib/plan-pricing");
  const plans = PAID_PLAN_IDS.map((id) => ({ id, price_usd: planPrice(id, withBot) }));
  const tiers = plans;

  let earned: any = null;
  if (targetPlanId) {
    earned = tiers.find((p: any) => p.id === targetPlanId);
    // Safety check: if they paid enough for it, use it.
    // We compare against the plan's wallet_usd value which represents its cost.
    const required = Number(earned?.price_usd ?? 0);
    if (earned && paidUsd + 0.01 < required) {
      earned = null; // didn't pay enough for the target
    }
  }

  // Fallback to auto-detection if no specific target or target was underpaid
  if (!earned) {
    earned = tiers.filter((p: any) => paidUsd + 0.01 >= Number(p.price_usd)).pop() as any;
  }

  // Paid Founding members use the same 30-day periods as other accounts.
  {
    const { data: founding } = await (supabaseAdmin as any).rpc("is_founding_member", { _user_id: userId });
    if (founding) {
      const { data: s } = await (supabaseAdmin as any)
        .from("user_subscriptions")
        .select("plan_id, lapsed_plan_id")
        .eq("user_id", userId)
        .maybeSingle();
      const priceOf = (id?: string | null) => Number(tiers.find((p: any) => p.id === id)?.price_usd ?? Infinity);
      const wanted = targetPlanId || s?.lapsed_plan_id || (s?.plan_id !== "free" ? s?.plan_id : null);
      const coversWanted = !!wanted && paidUsd + 0.01 >= priceOf(wanted);
      // An untargeted top-up that doesn't cover the member's current plan is just
      // credit: never swap an active (or trial) Founding plan for a lower tier.
      const onPaidPlan = !!s?.plan_id && s.plan_id !== "free";
      const planId = coversWanted ? wanted : !targetPlanId && onPaidPlan ? null : earned?.id;
      if (planId) {
        const { error } = await (supabaseAdmin as any).rpc("renew_founding_plan", { _user_id: userId, _plan_id: planId });
        if (error) throw new Error(`renewal: ${error.message}`);
        return planId as string;
      }
    }
  }

  if (!earned) return null;

  const { data: sub } = await supabaseAdmin
    .from("user_subscriptions")
    .select("plan_id, is_trial, current_period_end")
    .eq("user_id", userId)
    .maybeSingle();
  const { paidPeriodEnd } = await import("@/lib/plan-pricing");

  // Paying again for the plan you already have extends it by one period.
  if (sub?.plan_id === earned.id && !(sub as any).is_trial) {
    if (targetPlanId !== earned.id) return null;
    const end = paidPeriodEnd({ samePlan: true, currentEnd: (sub as any).current_period_end });
    const { error } = await supabaseAdmin
      .from("user_subscriptions")
      .update({ status: "active", current_period_end: end, renewal_due_at: end, renewal_notice_at: null, lapsed_plan_id: null, lapsed_at: null, updated_at: new Date().toISOString() } as any)
      .eq("user_id", userId);
    if (error) throw new Error("Could not activate the paid plan. Please retry approval.");
    return earned.id as string;
  }
  // Downgrades are allowed only when explicitly targeted via targetPlanId.
  // A plain wallet top-up (no target) must never demote a higher tier.
  if (!targetPlanId) {
    const priceOf = (id?: string | null) =>
      Number((plans ?? []).find((p: any) => p.id === id)?.price_usd ?? 0);
    if (priceOf(sub?.plan_id) > Number(earned.price_usd)) return null;
  }

  const payload = {
    user_id: userId,
    plan_id: earned.id,
    status: "active",
    is_trial: false,
    trial_ends_at: null,
    // Every paid plan gets an end date so the hourly job moves it back to Free when unpaid.
    current_period_start: new Date().toISOString(),
    current_period_end: paidPeriodEnd({ samePlan: false, currentEnd: (sub as any)?.current_period_end }),
    updated_at: new Date().toISOString(),
  };
  if (sub) {
    const { error } = await supabaseAdmin.from("user_subscriptions").update(payload).eq("user_id", userId);
    if (error) throw new Error("Could not activate the paid plan. Please retry approval.");
  } else {
    const { error } = await supabaseAdmin.from("user_subscriptions").insert(payload);
    if (error) throw new Error("Could not activate the paid plan. Please retry approval.");
  }
  return earned.id as string;
}

/** Approve an order: credit the wallet once, log redemption, mark approved. */
export async function approveOrder(orderId: string, by: string) {
  const { data: order } = await supabaseAdmin
    .from("payment_orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) throw new Error("Order not found.");
  if (order.status === "approved") return { ok: true as const, alreadyDone: true };

  const { isPaidPlanId, orderCreditToAdd, planOrderCovers, planPrice } = await import("@/lib/plan-pricing");
  const isPlanOrder = isPaidPlanId(order.target_plan_id);
  const { isPurchasePromo } = await import("../purchase-promos");
  const purchaseOffer = isPlanOrder && isPurchasePromo(order.promo_code);
  if (purchaseOffer) {
    const { claimPurchasePromo } = await import("../purchase-promos.server");
    await claimPurchasePromo(order.id);
  }
  const meta = {
    order_id: order.id,
    network: order.network,
    tx_hash: order.tx_hash,
    promo_code: order.promo_code,
    bonus_usd: Number(order.bonus_usd ?? 0),
    approved_by: by,
  };
  let credit: number;

  if (isPlanOrder) {
    // Plan payment: start the plan, then add only that plan's API credit. The rest of the
    // price pays for Terminal / JX Bot access and never lands in the wallet.
    const balanceOf = async () => {
      const { data } = await supabaseAdmin.from("credit_balances").select("balance").eq("user_id", order.user_id).maybeSingle();
      return Number(data?.balance ?? 0);
    };
    const before = await balanceOf();
    let applied: string | null = null;
    const payUsd = Number(order.pay_amount_usd ?? 0);
    const withBot = (order as any).with_bot !== false;
    const covers = planOrderCovers({
      planId: order.target_plan_id,
      payUsd,
      discountUsd: order.promo_code ? Number(order.bonus_usd ?? 0) : 0,
      withBot,
    });
    // A covered order (discount promos included) counts as the full plan price; an
    // underpaid one only buys whatever plan the amount actually covers.
    const paidForPlan = covers && isPaidPlanId(order.target_plan_id) ? Math.max(payUsd, planPrice(order.target_plan_id, withBot)) : payUsd;
    try {
      applied = await applyPlanForPayment(order.user_id, paidForPlan, order.target_plan_id, withBot);
      // The plan now carries JX Bot only if this order was bought with it (a seat or a renewal).
      if (applied || covers) {
        await (supabaseAdmin as any).from("user_subscriptions").update({ bot_included: withBot }).eq("user_id", order.user_id);
      }
      if (withBot) await ensureMt5License(order.user_id);
    } catch (e) {
      console.error("plan upgrade on approval failed", (e as Error)?.message);
      throw new Error("The plan could not be activated; the payment has not been marked approved. Please retry.");
    }
    const after = await balanceOf();
    const creditPlan = applied ?? (covers ? order.target_plan_id : null);
    credit = orderCreditToAdd({ planId: creditPlan, topupCreditUsd: 0, gainedFromPlanSwitch: after - before });
    if (credit > 0) {
      await creditWallet({ userId: order.user_id, amount: credit, reason: "plan_credit", metadata: { ...meta, plan_id: creditPlan } });
    }
    credit = Math.round(Math.max(0, after - before + credit) * 100) / 100;
  } else {
    // Credit top-up: adds exactly the credit bought and never changes the plan.
    credit = orderCreditToAdd({ planId: null, topupCreditUsd: Number(order.credit_usd) });
    if (credit > 0) {
      await creditWallet({ userId: order.user_id, amount: credit, reason: "topup_crypto", metadata: meta });
    }
  }

  if (order.promo_code && !purchaseOffer) {
    await supabaseAdmin.from("promo_redemptions").insert({
      code: order.promo_code,
      user_id: order.user_id,
      order_id: order.id,
      pay_amount_usd: Number(order.pay_amount_usd),
      bonus_usd: Number(order.bonus_usd ?? 0),
    });
    await bumpPromoUsage(order.promo_code);
  }



  await supabaseAdmin
    .from("payment_orders")
    .update({
      status: "approved",
      credited_usd: credit,
      decided_at: new Date().toISOString(),
      decided_by: by,
    })
    .eq("id", order.id);

  try {
    const { sendPaymentEmail } = await import("./email.server");
    await sendPaymentEmail({ kind: "approved", order: { ...order, credited_usd: credit } });
  } catch (e) {
    console.error("payment approve email failed", (e as Error)?.message);
  }

  return { ok: true as const, alreadyDone: false };
}

export async function rejectOrder(orderId: string, reason: string, by: string) {
  const { data: order } = await supabaseAdmin
    .from("payment_orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) throw new Error("Order not found.");
  if (order.status === "approved") throw new Error("Order is already approved.");

  await supabaseAdmin
    .from("payment_orders")
    .update({
      status: "rejected",
      reject_reason: reason,
      decided_at: new Date().toISOString(),
      decided_by: by,
    })
    .eq("id", order.id);

  try {
    const { sendPaymentEmail } = await import("./email.server");
    await sendPaymentEmail({ kind: "rejected", order: { ...order, reject_reason: reason } });
  } catch (e) {
    console.error("payment reject email failed", (e as Error)?.message);
  }
  return { ok: true as const };
}

/** After a plan payment, create one JX Bot license (bound to an MT5 account later) if the user has none. */
export async function ensureMt5License(userId: string) {
  const { isMt5Plan, newLicenseKey } = await import("@/lib/mt5-licenses");
  const db = supabaseAdmin as any;
  const { data: sub } = await db.from("user_subscriptions").select("plan_id,is_trial").eq("user_id", userId).maybeSingle();
  if (!sub || sub.is_trial || !isMt5Plan(sub.plan_id)) return;
  const { count } = await db.from("mt5_licenses").select("id", { count: "exact", head: true }).eq("user_id", userId).is("revoked_at", null);
  if ((count ?? 0) > 0) {
    // Upgrades/downgrades: existing licenses follow the current paid plan.
    await db.from("mt5_licenses").update({ plan_id: sub.plan_id })
      .eq("user_id", userId).is("revoked_at", null).neq("plan_id", sub.plan_id);
    return;
  }
  await db.from("mt5_licenses").insert({ user_id: userId, license_key: newLicenseKey(), plan_id: sub.plan_id });
}
