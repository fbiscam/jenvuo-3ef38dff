import type { ChatAttachment } from '@/components/dashboard/chat-attachments';
export type ChatDraft={text:string;files:ChatAttachment[]};
export function parseChatDraft(value:unknown):ChatDraft {
 if(!value||typeof value!=='object')return {text:'',files:[]};
 const v=value as Partial<ChatDraft>;
 const files=(Array.isArray(v.files)?v.files:[]).filter(f=>f&&typeof f.id==='string'&&typeof f.name==='string'&&(f.kind==='image'?typeof f.url==='string'&&/^data:image\/(png|jpeg|webp|gif);base64,/i.test(f.url):f.kind==='doc'&&typeof f.text==='string'));
 return {text:typeof v.text==='string'?v.text:'',files};
}
export function draftCanSave(userId:string|undefined,key:string|null,temporary:boolean,ready:boolean){return !!userId&&!!key&&!temporary&&ready;}
export async function draftFiles(files:File[]):Promise<ChatAttachment[]> {return Promise.all(files.map(async f=>({id:crypto.randomUUID(),name:f.name,kind:'image' as const,url:await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(new Error('File read failed'));r.readAsDataURL(f);})})));}
export async function restoreDraftFiles(files:ChatAttachment[]):Promise<File[]> {return Promise.all(files.map(async f=>{if(f.kind==='doc')return new File([f.text],f.name,{type:'text/plain'});const response=await fetch(f.url);const blob=await response.blob();return new File([blob],f.name,{type:blob.type});}));}
