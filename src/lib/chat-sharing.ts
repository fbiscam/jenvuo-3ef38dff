import {supabase} from '@/integrations/supabase/client';
import {publicChatTurns} from './assistant-preferences';
import {readConversation} from './chat-history';
export const sharedLinksKey=(uid:string)=>['shared-chat-links',uid];
export const sharedChatUrl=(id:string)=>`https://jenvu.com/share/${id}`;
export async function shareChat(uid:string,id:string){const snapshot=await readConversation(uid,id);if(!snapshot?.turns.length)throw new Error('Save a conversation before sharing it.');const {data:chat,error:readError}=await supabase.from('playground_conversations').select('title').eq('id',id).eq('user_id',uid).single();if(readError)throw new Error('Could not read this chat.');const {data,error}=await supabase.from('shared_chat_links').insert({user_id:uid,conversation_id:id,title:chat.title,turns:publicChatTurns(snapshot.turns)}).select('id').single();if(error)throw new Error('Could not create a public link.');return data.id;}
export async function listSharedLinks(uid:string,offset:number){const {data,error}=await supabase.from('shared_chat_links').select('id,title,created_at').eq('user_id',uid).order('created_at',{ascending:false}).order('id').range(offset,offset+49);if(error)throw new Error('Could not load your public links.');return data;}
export async function deleteSharedLinks(uid:string,id?:string){let q=supabase.from('shared_chat_links').delete().eq('user_id',uid);if(id)q=q.eq('id',id);const {error}=await q;if(error)throw new Error('Could not delete the public link.');}
