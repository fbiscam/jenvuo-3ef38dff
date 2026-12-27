import {useEffect,useRef,useState} from 'react';
import {useMutation} from '@tanstack/react-query';
import {supabase} from '@/integrations/supabase/client';
import {parseChatDraft,draftCanSave,type ChatDraft} from '@/lib/chat-drafts';
export function useChatDraft(uid:string|undefined,key:string|null,temporary:boolean,text:string,files:ChatDraft['files'],restore:(draft:ChatDraft)=>void,enabled=true){
 const [ready,setReady]=useState(false),[status,setStatus]=useState('');
 const restoreRef=useRef(restore);restoreRef.current=restore;
 const latest=useRef({text,files});latest.current={text,files};
 const baseline=useRef(''),queue=useRef(Promise.resolve());
 const save=useMutation({mutationFn:async(data:ChatDraft)=>{if(!uid||!key)return;const result=await supabase.from('chat_drafts').upsert({user_id:uid,draft_key:key,data:JSON.parse(JSON.stringify(data)),updated_at:new Date().toISOString()});if(result.error)throw new Error('Draft not saved');}});
 const mutate=useRef(save.mutateAsync);mutate.current=save.mutateAsync;
 useEffect(()=>{setReady(false);setStatus('');if(!uid||!key||!enabled)return;if(temporary){setReady(true);return;}let stopped=false;const initial=JSON.stringify(latest.current);
 void supabase.from('chat_drafts').select('data').eq('user_id',uid).eq('draft_key',key).maybeSingle().then(({data,error})=>{if(stopped)return;if(error){setStatus('Draft could not load');return;}const draft=parseChatDraft(data?.data);if(initial===JSON.stringify(latest.current)&&!latest.current.text&&!latest.current.files.length){baseline.current=JSON.stringify(draft);restoreRef.current(draft);}else baseline.current=JSON.stringify(draft);if(draft.text||draft.files.length)setStatus('Draft saved');setReady(true);});return()=>{stopped=true;};},[uid,key,temporary,enabled]);
 useEffect(()=>{if(!enabled||!draftCanSave(uid,key,temporary,ready))return;const draft={text,files},json=JSON.stringify(draft);if(json===baseline.current)return;setStatus('Saving draft…');
 const timer=setTimeout(()=>{queue.current=queue.current.catch(()=>{}).then(()=>mutate.current(draft)).then(()=>{baseline.current=json;if(JSON.stringify(latest.current)===json)setStatus(text||files.length?'Draft saved':'');}).catch(()=>setStatus('Draft not saved — please try again'));},300);
 return()=>clearTimeout(timer);},[uid,key,temporary,ready,text,files,enabled]);
 const clear=()=>{if(!uid||!key||temporary||!enabled)return;baseline.current=JSON.stringify({text:'',files:[]});queue.current=queue.current.catch(()=>{}).then(()=>mutate.current({text:'',files:[]})).then(()=>{}).catch(()=>setStatus('Draft not saved — please try again'));};
 return {status: ready && !temporary && enabled && JSON.stringify({text,files})!==baseline.current ? 'Saving draft…' : status,clear};
}
