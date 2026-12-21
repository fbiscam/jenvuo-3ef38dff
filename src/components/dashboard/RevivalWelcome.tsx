import {VoiceQueryButton} from "./VoiceQueryButton";
import {useAssistantPreferences} from "./useAssistantPreferences";
import {useRevivalChat} from "./RevivalChatContext";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUp, ChevronDown, ChevronRight, Image, Plus } from "lucide-react";
import { useAuthUser } from "@/hooks/useAuthUser";

/** Reference welcome screen, connected to Jenvu's existing Chat playground. */
export default function RevivalWelcome({ name }: { name: string }) {
  const { user } = useAuthUser();
  const {preferences}=useAssistantPreferences(user?.id??"");
  const {taskMode,setTaskMode}=useRevivalChat();
  const navigate = useNavigate();
  const [draft, setDraft] = useState("");
  const firstName = (name.trim() || user?.email?.split("@")[0] || "there").split(" ")[0];
  return (
    <section className="home-page" aria-label="Your Jenvu workspace">
      <div className="welcome">
        <h1>Happy holidays, {firstName}!</h1>
        <Link to="/dashboard/images" className="celebrate-chip"><Image size={17} />Celebrate with images<ChevronRight size={15} /></Link>
      </div>
      <div className="home-composer"><form className="composer" onSubmit={(e) => {
        e.preventDefault();
        if (draft.trim()) void navigate({ to: "/dashboard/chat", state: (prev) => ({ ...prev, dashboardDraft: draft.trim() }) });
      }}>
        <Link to="/dashboard/chat" className="icon-button composer-plus" aria-label="Attach in Chat"><Plus size={22} /></Link>
        <textarea aria-label="Message Jenvu" placeholder="Ask anything" value={draft} onChange={(e) => setDraft(e.target.value)} rows={1} />
        <div className="composer-tools">
          <Link to="/dashboard/chat" className="model-picker">Jenvu AI<ChevronDown size={15} /></Link>
          {!draft.trim()?<VoiceQueryButton language={preferences.voice_language} onText={setDraft}/>:<button className="send-button" type="submit" aria-label="Continue in Chat"><ArrowUp size={20} /></button>}
        </div>
      </form>
      <div className="chat-task-switch" aria-label="Conversation mode"><button type="button" className={!taskMode?"active":""} onClick={()=>setTaskMode(false)}>Chat</button><button type="button" className={taskMode?"active":""} disabled={!preferences.task_enabled} onClick={()=>setTaskMode(true)}>Task</button></div></div>
    </section>
  );
}