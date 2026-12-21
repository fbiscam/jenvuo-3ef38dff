import { createFileRoute } from "@tanstack/react-router";
import ChatPlayground from "@/components/dashboard/RevivalChatPlayground";

export const Route = createFileRoute("/_authenticated/dashboard/chat")({
  head: () => ({
    meta: [
      { title: "Chat API · Jenvu Console" },
      { name: "description", content: "Try every Jenvu API model in a chat before you build with it." },
      { property: "og:title", content: "Chat API · Jenvu Console" },
      { property: "og:description", content: "Try every Jenvu API model in a chat before you build with it." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => <ChatPlayground />,
});

