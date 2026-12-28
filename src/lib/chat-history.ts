import { historyPredicates, type HistoryFilter } from './chat-history-filter';
import { supabase } from '@/integrations/supabase/client';
import { parseSavedSession, toSavedSession, type ChatSession } from './chat-session';
export type Conversation = { id: string; title: string; pinned: boolean; updated_at: string };
export const historyKey = (userId: string) => ['revival-conversations', userId] as const;
export function conversationTitle(s: ChatSession) { return (s.turns.find(t => t.role === 'user')?.display || s.turns.find(t => t.role === 'user')?.content || 'New chat').replace(/\s+/g,' ').trim().slice(0,80); }
export function historySections(chats: Conversation[], search: string) { const filtered=chats.filter(c=>c.title.toLowerCase().includes(search.toLowerCase())); return {pinned:filtered.filter(c=>c.pinned),recent:filtered.filter(c=>!c.pinned)}; }
export function fullConversation(s: ChatSession): ChatSession { return {...toSavedSession(s),turns:s.turns.map(t=>({...t,files:t.files?.map(f=>({...f,...(f.url && /^(data:image\/(png|jpeg|webp|gif);base64,|https:\/\/)/i.test(f.url)?{url:f.url}:{url:undefined})})),image:t.image && /^(data:image\/(png|jpeg|webp|gif);base64,|https:\/\/)/i.test(t.image)?t.image:undefined}))}; }
/** An older queued snapshot must not remove a completed image from the same retained turn. */
export function preserveCompletedImages(next: ChatSession, previous: ChatSession | null): ChatSession {
  const images = new Map(previous?.turns.filter(t => t.image && t.imageFinal).map(t => [t.id, t]));
  return fullConversation({...next, turns: next.turns.map(t => {
    const old = images.get(t.id);
    return old && (!t.image || !t.imageFinal) && t.role === old.role && t.model === 'image'
      ? {...t, image: old.image, imageFinal: true} : t;
  })});
}
export async function listConversations(userId: string, offset: number, search: string, status: HistoryFilter = "All") { let q=supabase.from('playground_conversations').select('id,title,pinned,updated_at').eq('user_id',userId).order('pinned',{ascending:false}).order('updated_at',{ascending:false}).order('id').range(offset,offset+49);if(search.trim())q=q.ilike('title',`%${search.replace(/[%_]/g,'')}%`);const predicates=historyPredicates(status);if(predicates.role)q=q.eq('data->turns->-1->>role',predicates.role);if(predicates.error)q=q.eq('data->turns->-1->>error',predicates.error);if(predicates.ready)q=q.or('data->turns->-1->>error.is.null,data->turns->-1->>error.eq.false');const {data,error}=await q;if(error)throw new Error('Could not load your chats.');return data; }
export async function readConversation(userId:string,id:string) { const {data,error}=await supabase.from('playground_conversations').select('data').eq('user_id',userId).eq('id',id).maybeSingle();if(error)throw new Error('Could not open this chat.');return data?parseSavedSession(JSON.stringify(data.data)):null; }
export async function saveConversation(userId:string,id:string,s:ChatSession) { const {data:exists,error:readError}=await supabase.from('playground_conversations').select('id,data').eq('id',id).eq('user_id',userId).maybeSingle();if(readError)throw new Error('Could not save your chat.');const previous=exists?parseSavedSession(JSON.stringify(exists.data)):null;const data=JSON.parse(JSON.stringify(preserveCompletedImages(s,previous)));const updated_at=new Date().toISOString();const result=exists?await supabase.from('playground_conversations').update({data,updated_at}).eq('id',id).eq('user_id',userId):await supabase.from('playground_conversations').insert({id,user_id:userId,title:conversationTitle(s),data,updated_at});if(result.error)throw new Error('Could not save your chat. Please try again.'); }
export async function changeConversation(userId:string,id:string,action:'pin'|'rename'|'delete',value?:string|boolean) { const q=supabase.from('playground_conversations');const result=action==='delete'?await q.delete().eq('id',id).eq('user_id',userId):await q.update(action==='pin'?{pinned:value===true}:{title:String(value||'New chat').trim().slice(0,128)}).eq('id',id).eq('user_id',userId);if(result.error)throw new Error('Could not update your chat.'); }
