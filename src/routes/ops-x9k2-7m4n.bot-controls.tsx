import { createFileRoute } from "@tanstack/react-router";
import { OpsStandalone } from "@/components/ops/OpsStandalone";
import { BotControlsPage } from "@/components/ops/BotControlsPage";

export const Route = createFileRoute("/ops-x9k2-7m4n/bot-controls")({
  head: () => ({ meta: [
    { title: "Jenvu Ops Console · JX Bot Controls" },
    { name: "description", content: "Restricted JX Bot emergency controls, targets and safety settings." },
    { property: "og:title", content: "Jenvu Ops Console · JX Bot Controls" },
    { property: "og:description", content: "Restricted JX Bot emergency controls, targets and safety settings." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex,nofollow" },
  ] }),
  component: () => <OpsStandalone needsAccount={false}><BotControlsPage /></OpsStandalone>,
});