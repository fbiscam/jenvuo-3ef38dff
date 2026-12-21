import { createFileRoute } from "@tanstack/react-router";
import RevivalImages from "@/components/dashboard/RevivalImages";
export const Route = createFileRoute("/_authenticated/dashboard/images")({
 head: () => ({meta:[{title:"Images · Jenvu"},{name:"description",content:"Create images with featured, restyle, design and visualization styles."},{property:"og:title",content:"Images · Jenvu"},{property:"og:description",content:"Explore creative image styles in Jenvu."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},{name:"robots",content:"noindex"}]}),
 component: () => <RevivalImages />,
});
