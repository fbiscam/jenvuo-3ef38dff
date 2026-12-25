import { createFileRoute } from "@tanstack/react-router";
import { PageShell, H2, P, UL } from "@/components/PageShell";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Jenvu" },
      { name: "description", content: "Terms for Jenvu accounts, Terminal research, chart AI, API access and paid plans." },
      { property: "og:title", content: "Terms of Service — Jenvu" },
      { property: "og:description", content: "Terms for Jenvu accounts, paid subscriptions and educational trading tools." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:url", content: "https://jenvu.com/terms" },
    ],
    links: [{ rel: "canonical", href: "https://jenvu.com/terms" }],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <PageShell
      plain
      eyebrow="\n"
      highlight={{ title: 'Using Jenvu fairly', text: 'Jenvu provides educational market analysis tools. You are responsible for your own trading decisions, your account security and following these Terms.' }}
      title="Terms of Service"
      intro="These Terms govern your access to and use of Jenvu ('the Service'). By creating an account or using the Service you agree to them in full."
    >
      <section className="space-y-3">
        <H2>Trading risk and payments</H2>
        <P>Trade at your own risk. Trading can result in the loss of all your capital, and leveraged products can create losses beyond your deposit. Jenvu provides educational research, not financial advice or broker execution. To the fullest extent permitted by law, Jenvu and its affiliates are not responsible for trading losses or decisions made using its tools. No result, profit, entry, exit or email delivery is guaranteed.</P>
        <P>All plan purchases and renewals are non-refundable, including unused access and credits, cancellation and losses from trading. Nothing in this policy excludes a refund or other remedy required by applicable law. Read the <a href="/disclaimer" className="underline">Risk Disclaimer</a> and <a href="/refund" className="underline">Refund Policy</a> before purchasing.</P>
      </section>

      <section className="space-y-3">
        <H2>1. Eligibility</H2>
        <P>You must be at least 18 years old and legally able to enter into a binding contract in your jurisdiction. By using Jenvu you confirm you meet both conditions.</P>
      </section>

      <section className="space-y-3">
        <H2>2. Your account</H2>
        <UL>
          <li>Provide accurate information when signing up and keep it current.</li>
          <li>You are responsible for safeguarding your credentials and all activity under your account.</li>
          <li>Notify us at <a href="mailto:support@jenvu.com" className="underline">support@jenvu.com</a> immediately of any unauthorised access.</li>
          <li>One person per account; do not share or resell your credentials.</li>
        </UL>
      </section>

      <section className="space-y-3">
        <H2>3. Acceptable use</H2>
        <P>You agree not to:</P>
        <UL>
          <li>Reverse engineer, scrape, or use automated means to access the Service beyond documented APIs.</li>
          <li>Resell, sublicense, or redistribute Jenvu's analysis to third parties without written permission.</li>
          <li>Use the Service to violate any law, infringe intellectual property, or harm others.</li>
          <li>Interfere with security, rate limits, or the integrity of the Service.</li>
          <li>Submit content that is unlawful, harmful, deceptive, or malicious.</li>
        </UL>
      </section>

      <section className="space-y-3">
        <H2>4. Subscriptions & billing</H2>
        <P>Paid access is activated only after payment is approved. Each monthly plan lasts 30 days; continuing access requires an approved renewal payment. Without renewal, the account returns to Free when the paid period ends. API credit is subject to its expiry and usage limits. See the Refund Policy and Cancellation Policy for payment and cancellation conditions.</P>
      </section>

      <section className="space-y-3">
        <H2>5. Intellectual property</H2>
        <P>Jenvu, its content, code, models, design, and trademarks are owned by us or our licensors. We grant you a limited, revocable, non-exclusive, non-transferable license to use the Service for your personal trading research. All other rights are reserved.</P>
        <P>Any content you submit (prompts, notes, journal entries) remains yours. You grant us a worldwide, royalty-free license to process it solely to operate and improve the Service.</P>
      </section>

      <section className="space-y-3">
        <H2>6. No financial advice</H2>
        <P>The Service is for informational and educational purposes only and is not investment, financial, tax, or legal advice. See the <a href="/disclaimer" className="underline">Risk Disclaimer</a> for full details. You are solely responsible for your trading decisions.</P>
      </section>

      <section className="space-y-3">
        <H2>7. Service availability</H2>
        <P>We aim for high availability but do not guarantee uninterrupted access. The Service may be modified, suspended, or discontinued for maintenance, upgrades, or any other reason without liability to you.</P>
      </section>

      <section className="space-y-3">
        <H2>8. Disclaimer of warranties</H2>
        <P>THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING FITNESS FOR A PARTICULAR PURPOSE, MERCHANTABILITY, ACCURACY, AND NON-INFRINGEMENT, TO THE FULLEST EXTENT PERMITTED BY LAW.</P>
      </section>

      <section className="space-y-3">
        <H2>9. Limitation of liability</H2>
        <P>TO THE MAXIMUM EXTENT PERMITTED BY LAW, JENVU AND ITS AFFILIATES SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY TRADING LOSSES, LOST PROFITS, LOST DATA, OR LOST OPPORTUNITIES, ARISING OUT OF OR RELATED TO YOUR USE OF THE SERVICE. OUR TOTAL AGGREGATE LIABILITY SHALL NOT EXCEED THE GREATER OF (A) THE AMOUNT YOU PAID US IN THE 12 MONTHS BEFORE THE EVENT GIVING RISE TO LIABILITY OR (B) USD 100.</P>
      </section>

      <section className="space-y-3">
        <H2>10. Indemnification</H2>
        <P>You agree to indemnify and hold Jenvu, its affiliates, officers, and employees harmless from any claim, loss, or expense (including reasonable legal fees) arising from your breach of these Terms, your use of the Service, or your trading activity.</P>
      </section>

      <section className="space-y-3">
        <H2>11. Termination</H2>
        <P>We may suspend or terminate your access at any time for breach of these Terms, suspected fraud, or to protect the Service. You may close your account at any time from the dashboard or by emailing support.</P>
      </section>

      <section className="space-y-3">
        <H2>12. Governing law</H2>
        <P>These Terms are governed by the laws of the jurisdiction where Jenvu is established, without regard to conflict-of-laws principles. Any dispute will be resolved in the competent courts of that jurisdiction, unless mandatory consumer-protection law in your country of residence provides otherwise.</P>
      </section>

      <section className="space-y-3">
        <H2>13. Changes</H2>
        <P>We may update these Terms. Material changes are announced in-app or by email at least 14 days before they take effect. Continued use after the effective date constitutes acceptance.</P>
      </section>

      <section className="space-y-3">
        <H2>14. Contact</H2>
        <P>Questions about these Terms: <a href="mailto:support@jenvu.com" className="underline">support@jenvu.com</a>.</P>
      </section>
    </PageShell>
  );
}
