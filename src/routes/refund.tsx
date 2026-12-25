import { createFileRoute } from "@tanstack/react-router";
import { PageShell, H2, P, UL } from "@/components/PageShell";

export const Route = createFileRoute("/refund")({
  head: () => ({
    meta: [
      { title: "Refund Policy — Jenvu" },
      { name: "description", content: "Jenvu plan purchases and renewals are non-refundable except where applicable law requires a remedy. Trading is at your own risk." },
      { property: "og:title", content: "Refund Policy — Jenvu" },
      { property: "og:description", content: "Jenvu plan purchases and renewals are non-refundable except where applicable law requires a remedy. Trading is at your own risk." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:url", content: "https://jenvu.com/refund" },
    ],
    links: [{ rel: "canonical", href: "https://jenvu.com/refund" }],
  }),
  component: RefundPage,
});

function RefundPage() {
  return (
    <PageShell plain eyebrow="Legal" title="Refund Policy" intro="Please read this policy before buying or renewing Jenvu's digital Terminal service.">
      <section className="space-y-3"><H2>1. All sales are final</H2><P>All plan purchases and renewals are non-refundable, including unused access and credits, cancellation and losses from trading. Nothing in this policy excludes a refund or other remedy required by applicable law.</P></section>
      <section className="space-y-3"><H2>2. Unused access and credits</H2><P>Not using the service, unused credits, an early cancellation or an account deletion does not create a right to a refund. Credits are not cash, cannot be withdrawn and remain subject to their stated expiry. Earlier purchases remain subject to the terms accepted at purchase and applicable law.</P></section>
      <section className="space-y-3"><H2>3. Trading losses</H2><P>Trade at your own risk. Trading can result in the loss of all your capital, and leveraged products can create losses beyond your deposit. Jenvu provides educational research, not financial advice or broker execution. To the fullest extent permitted by law, Jenvu and its affiliates are not responsible for trading losses or decisions made using its tools. No result, profit, entry, exit or email delivery is guaranteed. Trading losses do not qualify for a refund of a Jenvu purchase.</P></section>
      <section className="space-y-3"><H2>4. Payment mistakes and service issues</H2><P>If you believe a payment was duplicated, sent to the wrong network or not credited, contact support with your order ID and transaction ID. We will investigate; this does not guarantee a refund. Never send a private key, seed phrase or password.</P></section>
      <section className="space-y-3"><H2>5. Mandatory rights</H2><P>Nothing here limits rights or remedies that cannot legally be excluded. Where mandatory consumer-protection law requires a refund or other remedy, that law takes priority.</P></section>
      <section className="space-y-3"><H2>6. Contact</H2><P>For payment and service questions, email <a href="mailto:support@jenvu.com" className="underline">support@jenvu.com</a> with your account email and order ID.</P></section>
    </PageShell>
  );
}
