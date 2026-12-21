import { createFileRoute } from "@tanstack/react-router";
import RevivalStudents from "@/components/dashboard/RevivalStudents";
export const Route = createFileRoute("/_authenticated/dashboard/students")({
 head: () => ({meta:[{title:"Students · Jenvu"},{name:"description",content:"Study with guided lessons, quizzes, flashcards and syllabus help."},{property:"og:title",content:"Students · Jenvu"},{property:"og:description",content:"Level up your studying with Jenvu."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},{name:"robots",content:"noindex"}]}),
 component: () => <RevivalStudents />,
});
