import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell, H2, P, UL } from "@/components/PageShell";

export const Route = createFileRoute("/cancellation")({
  head: () => ({
    meta: [
      { title: "Cancellation Policy — Jenvu" },
      { name: "description", content: "How to cancel your Jenvu subscription, when it takes effect and how it affects billing and credits." },
      { property: "og:title", content: "Cancellation Policy — Jenvu" },
      { property: "og:description", content: "How to cancel your Jenvu subscription, when it takes effect and how it affects billing and credits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:url", content: "https://jenvu.com/cancellation" },
    ],
    links: [{ rel: "canonical", href: "https://jenvu.com/cancellation" }],
  }),
  component: CancellationPage,
});

function CancellationPage() {
  return (
    <PageShell
      plain
      eyebrow="Legal"
      highlight={{ title: 'Cancel any time', text: 'You can stop your subscription whenever you like. Cancellation ends paid access immediately and removes remaining plan credit. Payments are not refunded, except where law requires.' }}
      title="Cancellation Policy"
      intro="You can cancel your Jenvu subscription at any time. This policy explains how cancellation works and how it interacts with billing, credits and refunds."
    >
      <section className="space-y-3">
        <H2>Trading risk and payments</H2>
        <P>Trade at your own risk. Trading can result in the loss of all your capital, and leveraged products can create losses beyond your deposit. Jenvu provides educational research, not financial advice or broker execution. To the fullest extent permitted by law, Jenvu and its affiliates are not responsible for trading losses or decisions made using its tools. No result, profit, entry, exit or email delivery is guaranteed.</P>
        <P>All plan purchases and renewals are non-refundable, including unused access and credits, cancellation and losses from trading. Nothing in this policy excludes a refund or other remedy required by applicable law. Read the <a href="/disclaimer" className="underline">Risk Disclaimer</a> and <a href="/refund" className="underline">Refund Policy</a> before purchasing.</P>
      </section>

      <section className="space-y-3">
        <H2>1. Cancel anytime</H2>
        <P>You can cancel your subscription whenever you like:</P>
        <UL>
          <li>From your <Link to="/dashboard" className="underline">Dashboard</Link> → Billing section.</li>
          <li>Or by emailing <a href="mailto:support@jenvu.com" className="underline">support@jenvu.com</a> from your account email.</li>
        </UL>
      </section>

      <section className="space-y-3">
        <H2>2. When cancellation takes effect</H2>
        <P>Choosing Cancel plan takes effect immediately. Paid features end and remaining plan credit becomes $0.00. To keep the access you already purchased, do not cancel; simply choose not to pay for another renewal.</P>
      </section>

      <section className="space-y-3">
        <H2>3. No pro-rata refund for the remaining period</H2>
        <P>Consistent with our <Link to="/refund" className="underline">Refund Policy</Link>, we do not refund the unused portion of the current billing period. Cancel whenever you want, but the charge already made for the active cycle stands.</P>
      </section>

      <section className="space-y-3">
        <H2>4. Auto-renewal</H2>
        <P>Renewal requires a new USDT payment that is verified and approved. Jenvu does not automatically debit a card or crypto wallet. Without an approved renewal, paid access ends on the displayed expiry date.</P>
      </section>

      <section className="space-y-3">
        <H2>5. Downgrades</H2>
        <UL>
          <li>New purchases use the single Terminal plan. Existing subscriptions retain their purchased terms until expiry.</li>
          <li>Cancellation does not refund the remaining paid period or unused credits, except where required by law.</li>
          <li>Downgrades themselves are not refundable.</li>
        </UL>
      </section>

      <section className="space-y-3">
        <H2>6. Reactivation</H2>
        <P>You can resubscribe at any time from the <Link to="/pricing" className="underline">pricing page</Link>. Your journal, saved signals and history stay attached to your account.</P>
      </section>

      <section className="space-y-3">
        <H2>7. Account deletion</H2>
        <P>Cancelling a subscription is different from deleting your account. To fully delete your account and associated data, see our <Link to="/privacy" className="underline">Privacy Policy</Link> or email support.</P>
      </section>

      <section className="space-y-3">
        <H2>8. Contact</H2>
        <P>Questions about cancellation? Email <a href="mailto:support@jenvu.com" className="underline">support@jenvu.com</a>.</P>
      </section>
    </PageShell>
  );
}
