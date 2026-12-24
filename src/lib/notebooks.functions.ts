import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { publicNotebookUrl } from "./notebooks";

const idSchema=z.object({id:z.string().uuid()});
export const createNotebook=createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator(z.object({title:z.string().trim().min(1).max(120),mode:z.enum(["organize","study"])})).handler(async({data,context})=>{
 const {data:row,error}=await context.supabase.from("notebooks").insert({...data,user_id:context.userId}).select("id").single();
 if(error)throw new Error("Could not create your notebook. Please try again.");return row.id;
});
export const editNotebook=createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator(idSchema.extend({action:z.enum(["rename","delete"]),title:z.string().trim().min(1).max(120).optional()})).handler(async({data,context})=>{
 if(data.action==="rename"&&!data.title)throw new Error("Enter a notebook name.");
 const result=data.action==="delete"?await context.supabase.from("notebooks").delete().eq("id",data.id).eq("user_id",context.userId).select("id"):await context.supabase.from("notebooks").update({title:data.title!,updated_at:new Date().toISOString()}).eq("id",data.id).eq("user_id",context.userId).select("id");
 if(result.error||!result.data?.length)throw new Error("Could not update your notebook.");return {ok:true};
});
export const addNotebookSource=createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator(z.object({notebookId:z.string().uuid(),title:z.string().trim().min(1).max(200),kind:z.enum(["text","file","image","website"]),content:z.string().max(4000000).default(""),url:z.string().max(2000).optional()})).handler(async({data,context})=>{
 const {data:book,error:bookError}=await context.supabase.from("notebooks").select("id").eq("id",data.notebookId).eq("user_id",context.userId).maybeSingle();
 if(bookError||!book)throw new Error("Notebook not found.");
 let content=data.content;
 let url:string|null=null;
 if(data.kind==="website"){
  url=publicNotebookUrl(data.url??"");
  const {scrapeNotebookWebsite}=await import("./notebooks.server");
  content=await scrapeNotebookWebsite(url);
 }else if(data.kind==="image"){
  const {sanitizePlaygroundImages}=await import("./playground");
  if(sanitizePlaygroundImages([content]).length!==1)throw new Error("This image could not be read.");
 }else{content=content.trim();if(!content||content.length>60000)throw new Error("Add readable text up to 60,000 characters.");}
 const {data:row,error}=await context.supabase.from("notebook_sources").insert({notebook_id:data.notebookId,user_id:context.userId,title:data.title,kind:data.kind,content,url}).select("id").single();
 if(error)throw new Error("Could not save this source.");return row.id;
});
export const deleteNotebookSource=createServerFn({method:"POST"}).middleware([requireSupabaseAuth]).inputValidator(idSchema).handler(async({data,context})=>{
 const {error}=await context.supabase.from("notebook_sources").delete().eq("id",data.id).eq("user_id",context.userId);if(error)throw new Error("Could not remove this source.");return {ok:true};
});
