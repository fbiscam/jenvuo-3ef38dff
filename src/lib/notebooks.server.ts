import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { notebookInstructions } from "./notebooks";
export async function scrapeNotebookWebsite(url:string){
 const key=process.env["FIRECRAWL_API_KEY"],lovable=process.env["LOVABLE_API_KEY"];
 if(!key||!lovable)throw new Error("Website sources are unavailable: Firecrawl is not connected.");
 const r=await fetch("https://connector-gateway.lovable.dev/firecrawl/v2/scrape",{method:"POST",headers:{Authorization:`Bearer ${lovable}`,"X-Connection-Api-Key":key,"Content-Type":"application/json"},body:JSON.stringify({url,formats:["markdown"],onlyMainContent:true}),signal:AbortSignal.timeout(25000)});
 if(!r.ok){console.error("Notebook website source failed",r.status,(await r.text()).slice(0,500));throw new Error(`Website could not be read (${r.status}). Check the URL or try copied text.`);}
 const j=await r.json() as {success?:boolean;data?:{markdown?:string}};
 if(j.success===false||!j.data?.markdown?.trim())throw new Error("No readable website text was returned. Try copied text instead.");
 return j.data.markdown.slice(0,60000);
}
export async function readNotebookContext(client:SupabaseClient<Database>,userId:string,id:string){
 const {data:book,error}=await client.from("notebooks").select("title,mode").eq("id",id).eq("user_id",userId).maybeSingle();
 if(error||!book)throw new Error("Notebook not found or access denied.");
 const sources: {title:string;kind:string;content:string;url:string|null}[]=[];
 let offset=0;
 for(;;){
  const {data:rows,error:e}=await client.from("notebook_sources").select("title,kind,content,url").eq("notebook_id",id).eq("user_id",userId).order("created_at").order("id").range(offset,offset+19);
  if(e)throw new Error("Could not read notebook sources. Please try again.");
  if(!rows?.length)break;sources.push(...rows);offset+=rows.length;
  if(offset>200)throw new Error("This notebook has too many sources for one reply. Remove sources or split them into another notebook.");
 }
 const images=sources.filter(s=>s.kind==="image").slice(0,4).map(s=>s.content);
 return {instructions:notebookInstructions(book.mode,sources),images};
}
