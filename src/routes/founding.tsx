import * as React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { NOTCH } from "@/components/site/page-primitives";
import {
  CALLOUT_BUTTON,
  FORM_SANS,
  FormCallout,
  FormField,
  FormHero,
  RadioCards,
  SUBMIT_BUTTON,
  formInputClass,
} from "@/components/forms/CenteredForm";
import { submitFoundingApplication, foundingStats } from "@/lib/founding.functions";
import { FOUNDING_APPLICATIONS_OPEN, FOUNDING_SEATS_PER_MONTH, formatSeatOpening, nextSeatOpening } from "@/lib/founding-seats";
import { FOUNDING_PLANS, foundingCreditFor } from "@/lib/founding-offer";
import { planPrice } from "@/lib/plan-pricing";

export const Route = createFileRoute("/founding")({
  head: () => ({
    meta: [
      { title: "Founding Trader Program — Jenvu" },
      {
        name: "description",
        content:
          FOUNDING_APPLICATIONS_OPEN ? `Invite-only program for 50 traders a month. New approved members complete ID review and a five-minute team Meet to start 30 days of Terminal access with $47 API credit.` : "Founding applications are closed. Existing unverified members complete ID review and a five-minute team Meet; previously verified members are unchanged.",
      },
      { property: "og:title", content: "Founding Trader Program" },
      {
        property: "og:description",
        content: FOUNDING_APPLICATIONS_OPEN ? "ID review and a five-minute team Meet activate 30 days of Terminal access with $47 API credit." : "Applications are closed. New verification uses ID review followed by a five-minute team Meet; verified members are unchanged.",
      },
      { property: "og:url", content: "https://jenvu.com/founding" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://jenvu.com/founding" }],
  }),
  component: FoundingPage,
});

function FoundingPage() {
  const submit = useServerFn(submitFoundingApplication);
  const stats = useServerFn(foundingStats);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [seats, setSeats] = React.useState<{ filled: number; total: number; nextOpenAt: string }>({ filled: 0, total: FOUNDING_SEATS_PER_MONTH, nextOpenAt: nextSeatOpening().toISOString() });

  React.useEffect(() => {
    let cancelled = false;
    const refresh = () => {
      stats()
        .then((s) => { if (!cancelled) setSeats({ filled: s.seatsFilled, total: s.seatsTotal, nextOpenAt: s.nextOpenAt }); })
        .catch(() => {});
    };
    refresh();
    // Seat counts change slowly: check once a minute, only while the tab is visible.
    const interval = window.setInterval(() => { if (document.visibilityState === "visible") refresh(); }, 60000);
    const onFocus = () => refresh();
    const onVisible = () => { if (document.visibilityState === "visible") refresh(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const remaining = Math.max(0, seats.total - seats.filled);
  const pct = Math.min(100, Math.round((seats.filled / seats.total) * 100));

  const [plan, setPlan] = React.useState<"ultra">("ultra");
  const [refEmail, setRefEmail] = React.useState<string>("");

  React.useEffect(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      const r = p.get("ref") || p.get("referrer") || "";
      if (r) setRefEmail(r);
    } catch {}
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSubmitting(true);
    try {
      const res = await submit({
        data: {
          full_name: String(fd.get("full_name") || ""),
          email: String(fd.get("email") || ""),
          whatsapp_number: String(fd.get("whatsapp_number") || ""),
          country: String(fd.get("country") || ""),
          broker: String(fd.get("broker") || ""),
          experience_years: fd.get("experience_years") ? Number(fd.get("experience_years")) : undefined,
          monthly_volume_usd: fd.get("monthly_volume_usd") ? Number(fd.get("monthly_volume_usd")) : undefined,
          referrer_email: String(fd.get("referrer_email") || ""),
          why_joining: String(fd.get("why_joining") || ""),
          myfxbook_url: String(fd.get("myfxbook_url") || ""),
          requested_plan: plan,
        } as any,
      });
      if (res.ok) {
        setSubmitted(true);
        toast.success("Application received. We'll be in touch.");
      } else {
        toast.error(res.error);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={`public-cloudflare min-h-dvh w-full bg-background text-gc-ink ${FORM_SANS} antialiased`}>
      <SiteHeader />

      <main className="mx-auto w-full max-w-[1232px] px-6 pb-24 pt-10 sm:pt-14">
        <div className="grid lg:grid-cols-[.85fr_1.15fr] lg:gap-16">
        <div className="pb-10 lg:pb-0 lg:pt-3">
        <FormHero eyebrow="Founding" title="Founding Trader Program">
          {FOUNDING_APPLICATIONS_OPEN ? "An invite-only program for 50 traders a month." : "New Founding applications are currently closed."}
        </FormHero>

        <div className="mt-8 grid gap-5 text-left">
          <div className="border-t py-5">
            <p className="text-[12px] text-gc-ink-muted">What you get</p>
            <p className="mt-1.5 text-[15px] leading-relaxed text-foreground">
              Approved traders get 30 days of the Terminal plan, with 24/7 indicators, paid News and $47 API credit after ID review and a five-minute team Meet. The monthly retail value is $199, not an application charge.
            </p>
          </div>
          <div className="border-t py-5">
            <p className="text-[12px] text-gc-ink-muted">How it works</p>
            <p className="mt-1.5 text-[15px] leading-relaxed text-foreground">
              Submit your ID within 2 days. After the team checks it, submit your WhatsApp number on Documents. The team sends a Meet link and completes a five-minute live check; final confirmation starts your 30-day plan. Previously verified members do not need this new step.
            </p>
          </div>
        </div>

        {FOUNDING_APPLICATIONS_OPEN && <FormCallout
          action={
            <Link to="/pricing" className={CALLOUT_BUTTON}>
              See plans and pricing
            </Link>
          }
        >
          <span className="text-foreground">{seats.filled} / {seats.total}</span> seats claimed this month · {remaining === 0 ? <>reopens {formatSeatOpening(new Date(seats.nextOpenAt))}</> : <>{remaining} left</>}
          <div className="mx-auto mt-3 h-1.5 max-w-[260px] overflow-hidden rounded-full bg-gc-pill">
            <div className="h-full rounded-full bg-foreground transition-all duration-700 ease-out" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-3">Prefer to start right away without applying?</p>
        </FormCallout>}

        </div>
        <div id="apply" className={`relative scroll-mt-24 border-t pt-6 ${NOTCH}`}>
          {submitted ? (
            <div className="border bg-card p-6" role="status" aria-live="polite">
              <h2 className="text-[22px] font-normal tracking-tight">Application received.</h2>
              <p className="mt-2 text-[15px] text-gc-ink-muted">
                Our team will review it and email you a decision within <span className="text-foreground">48 hours</span>. Please check your inbox and spam folder.
              </p>
              <Link to="/" className={`${CALLOUT_BUTTON} mt-5`}>Back to home</Link>
            </div>
          ) : !FOUNDING_APPLICATIONS_OPEN ? (
            <div className="border bg-card p-6" role="status" aria-live="polite">
              <h2 className="text-[22px] font-normal tracking-tight">Applications are closed for now.</h2>
              <p className="mt-2 text-[15px] text-gc-ink-muted">
                We aren't taking new Founding applications at the moment. Existing applications and member access are unchanged.
              </p>
              <Link to="/pricing" className={`${CALLOUT_BUTTON} mt-5`}>See plans and pricing</Link>
            </div>
          ) : remaining === 0 ? (
            <div className="border bg-card p-6" role="status" aria-live="polite">
              <h2 className="text-[22px] font-normal tracking-tight">Seats are full this month.</h2>
              <p className="mt-2 text-[15px] text-gc-ink-muted">
                All {seats.total} Founding seats for this month are taken. Seats open again on <span className="text-foreground">{formatSeatOpening(new Date(seats.nextOpenAt))}</span>.
              </p>
              <Link to="/pricing" className={`${CALLOUT_BUTTON} mt-5`}>See plans and pricing</Link>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-7">
              <div className="grid grid-cols-1 gap-x-4 gap-y-7 sm:grid-cols-2">
                <Field name="full_name" label="Full Name" required autoComplete="name" />
                <Field name="email" label="Email" type="email" required autoComplete="email" />
                <Field name="whatsapp_number" label="WhatsApp Number" type="tel" required autoComplete="tel" />
                <Field name="country" label="Country (optional)" autoComplete="country-name" />
                <Field name="broker" label="Broker (optional)" />
                <Field name="experience_years" label="Experience in years (optional)" type="number" />
                <Field key={`ref-${refEmail}`} name="referrer_email" label="Referred by email (optional)" type="email" defaultValue={refEmail} />
                <Field name="myfxbook_url" label="MyFxBook link (optional)" />
              </div>

              <FormField label="Plan" htmlFor="f-plan" required>
                <RadioCards
                  name="requested_plan"
                  value={plan}
                  onChange={setPlan}
                  options={FOUNDING_PLANS.map(id => ({ id, label: `Terminal · $${planPrice(id)}/mo value`, hint: "30 days" }))}
                />
                <p className="mt-3 text-[13px] leading-relaxed text-gc-ink-muted">Monthly retail value, not an application charge. Includes ${foundingCreditFor(plan).toFixed(2)} API credit after ID review and team Meet verification.</p>
              </FormField>

              <FormField label="Why do you want in?" htmlFor="f-why" required>
                <textarea
                  id="f-why"
                  name="why_joining"
                  required
                  minLength={10}
                  maxLength={1500}
                  rows={4}
                  placeholder="Tell us about your trading journey."
                  className={`${formInputClass()} min-h-[106px] resize-y`}
                />
              </FormField>

              <div>
                <button type="submit" disabled={submitting || remaining === 0} className={SUBMIT_BUTTON}>
                  {submitting ? "Submitting…" : remaining === 0 ? "This month is full" : "Submit application"}
                </button>
                <p className="mt-4 text-[13px] text-gc-ink-muted">
                  By applying you agree to Jenvu's{" "}
                  <Link to="/terms" className="text-foreground underline underline-offset-2">Terms</Link> and{" "}
                  <Link to="/disclaimer" className="text-foreground underline underline-offset-2">Risk Disclaimer</Link>. Trading involves significant risk.
                  {" "}Questions? <a href="mailto:support@jenvu.com" className="text-foreground underline underline-offset-2">support@jenvu.com</a>
                </p>
              </div>
            </form>
          )}
        </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

function Field(props: { name: string; label: string; type?: string; required?: boolean; defaultValue?: string; autoComplete?: string }) {
  const id = `f-${props.name}`;
  return (
    <FormField label={props.label} htmlFor={id} required={props.required}>
      <input
        id={id}
        name={props.name}
        type={props.type ?? "text"}
        required={props.required}
        autoComplete={props.autoComplete}
        defaultValue={props.defaultValue}
        className={formInputClass()}
      />
    </FormField>
  );
}
