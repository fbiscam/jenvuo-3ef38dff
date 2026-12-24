import {createFileRoute} from "@tanstack/react-router";
import NotebookWorkspace from "@/components/dashboard/NotebookWorkspace";
export const Route=createFileRoute("/_authenticated/dashboard/notebooks/$notebookId")({head:()=>({meta:[{title:"Notebook · Jenvu"},{name:"description",content:"Learn from your notebook sources and continue past chats."},{property:"og:title",content:"Notebook · Jenvu"},{property:"og:description",content:"Learn from your notebook sources and continue past chats."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},{name:"robots",content:"noindex"}]}),component:NotebookPage});
function NotebookPage(){const {notebookId}=Route.useParams();return <NotebookWorkspace key={notebookId} id={notebookId}/>;}
