import { useEffect, useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { PURCHASE_OFFERS } from "@/lib/purchase-promos";

export function PurchaseOffers({ compact = false }: { compact?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); }, []);
  const copy = async (code: string) => {
    try { await navigator.clipboard.writeText(code); toast.success("Promo code copied"); }
    catch { toast.error("Could not copy the promo code"); }
  };
  if (compact) return (
    <section aria-label="Purchase offers" className="grid gap-3 rounded-[24px] border border-gc-line bg-background p-4 text-gc-ink sm:grid-cols-2 sm:p-5">
      {PURCHASE_OFFERS.map(offer => {
        const expired = offer.endsAt !== null && now !== null && now >= Date.parse(offer.endsAt);
        return <div key={offer.code} className="flex min-w-0 flex-col items-start gap-2">
          <button type="button" disabled={expired} onClick={() => void copy(offer.code)} aria-label={`Copy ${offer.code}`} className="inline-flex items-center gap-2 rounded-lg border border-gc-line px-3 py-2 text-[12px] font-medium disabled:opacity-50">
            {offer.code} <Copy className="h-3 w-3" aria-hidden />
          </button>
          <p className="text-[11px] text-gc-ink-muted">{offer.endsAt === null ? "      No expiry" : expired ? "Expired 13 Dec 2026 · 06:56 UTC" : "Expires 13 Dec 2026 · 06:56 UTC"}</p>
        </div>;
      })}
    </section>
  );
  return (
    <section aria-label="Purchase offers" className="rounded-[20px] bg-gc-blue px-5 py-5 text-gc-on-blue sm:px-7">
      <div className="flex flex-col items-center justify-center gap-5 text-center lg:flex-row lg:gap-7">
        <p className="shrink-0 text-[11px] font-medium uppercase tracking-wide">Purchase offers</p>
        {PURCHASE_OFFERS.map(offer => {
          const expired = offer.endsAt !== null && now !== null && now >= Date.parse(offer.endsAt);
          return <div key={offer.code} className="flex min-w-0 flex-wrap items-center justify-center gap-x-3 gap-y-2 lg:border-l lg:border-gc-on-blue/25 lg:pl-7">
            <div className="text-left">
              <p className="text-[10px] uppercase tracking-wide opacity-70">{offer.kind}</p>
              <p className="text-[12px] font-medium uppercase">{offer.percent}% off · {offer.label}</p>
            </div>
            <button type="button" disabled={expired} onClick={() => void copy(offer.code)} aria-label={`Copy ${offer.code}`} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-gc-on-blue/20 bg-gc-on-blue/10 px-3 py-2 text-[11px] font-medium disabled:opacity-50">
              {offer.code} <Copy className="h-3 w-3" aria-hidden />
            </button>
            {offer.endsAt !== null && <p className="w-full text-[10px] opacity-70">{expired ? "Event ended" : "Ends 13 Dec 2026 · 06:56 UTC"}</p>}
          </div>;
        })}
      </div>
      <p className="mt-3 text-center text-[11px] opacity-65">All five monthly plans. One use per account; offers cannot be combined. Apply at payment. Plan API credit stays unchanged.</p>
    </section>
  );
}