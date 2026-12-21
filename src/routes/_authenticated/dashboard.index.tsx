import { createFileRoute } from "@tanstack/react-router";
import ChatPlayground from "@/components/dashboard/RevivalChatPlayground";
export const Route = createFileRoute("/_authenticated/dashboard/")({
  head: () => ({ meta: [
    { title: "Chat — Jenvu" }, { name: "description", content: "Your personal Jenvu assistant for ideas, research and creative work." },
    { property: "og:title", content: "Chat — Jenvu" }, { property: "og:description", content: "Your personal Jenvu assistant for ideas, research and creative work." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  component: () => <ChatPlayground />,
});
