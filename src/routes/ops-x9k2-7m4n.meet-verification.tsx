import { createFileRoute } from "@tanstack/react-router";
import { OpsStandalone } from "@/components/ops/OpsStandalone";
import { MeetVerificationPage } from "@/components/ops/admin/meet-verification";

export const Route = createFileRoute("/ops-x9k2-7m4n/meet-verification")({
  head: () => ({ meta: [
    { title: "WhatsApp / Meet Verification — Jenvu Ops" },
    { name: "description", content: "Restricted team review of Founding member Meet verification and activation." },
    { property: "og:title", content: "WhatsApp / Meet Verification — Jenvu Ops" },
    { property: "og:description", content: "Restricted Founding identity and Meet review." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OpsStandalone><MeetVerificationPage /></OpsStandalone>,
});