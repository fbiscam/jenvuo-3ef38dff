import {Link,useNavigate} from "@tanstack/react-router";
import {useInfiniteQuery,useMutation,useQueryClient} from "@tanstack/react-query";
import {useServerFn} from "@tanstack/react-start";
import {useState} from "react";
import {NotebookPen,MoreVertical,Pencil,Trash2} from "lucide-react";
import {Dialog,DialogContent,DialogTitle} from "@/components/ui/dialog";
import {DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuTrigger} from "@/components/ui/dropdown-menu";
import {editNotebook} from "@/lib/notebooks.functions";
import {notebookKey} from "@/lib/notebooks";
import {listNotebooks} from "./notebook-data";
import {toast} from "sonner";
export default function NotebookSidebar({userId,pathname,onNavigate,dark}:{userId:string;pathname:string;onNavigate:()=>void;dark:boolean}){
 const client=useQueryClient(),navigate=useNavigate(),edit=useServerFn(editNotebook);
 const [dialog,setDialog]=useState<{id:string;title:string;action:"rename"|"delete"}|null>(null),[title,setTitle]=useState("");
 const books=useInfiniteQuery({queryKey:notebookKey(userId),initialPageParam:0,queryFn:({pageParam})=>listNotebooks(userId,pageParam),getNextPageParam:(last,pages)=>last.length===30?pages.flat().length:undefined,enabled:!!userId});
 const change=useMutation({mutationFn:edit,onSuccess:(_r,v)=>{void client.invalidateQueries({queryKey:notebookKey(userId)});setDialog(null);if(v.data.action==="delete"&&pathname.endsWith(v.data.id))void navigate({to:"/dashboard/notebooks/new"});},onError:e=>toast.error(e.message)});
 return <><div className="notebook-sidebar-list">{books.data?.pages.flat().map(book=><div className="chat-row" key={book.id}><Link to="/dashboard/notebooks/$notebookId" params={{notebookId:book.id}} className={`nav-item ${pathname.endsWith(book.id)?"active":""}`} onClick={onNavigate}><NotebookPen size={20}/><span>{book.title}</span></Link><DropdownMenu modal={false}><DropdownMenuTrigger asChild><button className="icon-button" aria-label={`Notebook options for ${book.title}`}><MoreVertical size={16}/></button></DropdownMenuTrigger><DropdownMenuContent className={`revival-account-menu ${dark?"dark":""}`}><DropdownMenuItem onSelect={()=>{setDialog({...book,action:"rename"});setTitle(book.title);}}><Pencil/>Rename</DropdownMenuItem><DropdownMenuItem onSelect={()=>setDialog({...book,action:"delete"})}><Trash2/>Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div>)}{books.hasNextPage&&<button onClick={()=>void books.fetchNextPage()}>More notebooks</button>}{books.isError&&<button onClick={()=>void books.refetch()}>Retry notebooks</button>}</div><Dialog open={!!dialog} onOpenChange={v=>{if(!v)setDialog(null);}}><DialogContent className={`notebook-dialog ${dark?"dark":""}`}><DialogTitle>{dialog?.action==="rename"?"Rename notebook":"Delete notebook?"}</DialogTitle>{dialog?.action==="rename"?<input aria-label="Notebook name" value={title} onChange={e=>setTitle(e.target.value)} maxLength={120}/>:<p>This notebook, its sources and chats will be permanently deleted.</p>}<div className="notebook-dialog-actions"><button onClick={()=>setDialog(null)}>Cancel</button><button className="get-app" disabled={change.isPending||!dialog||(dialog.action==="rename"&&!title.trim())} onClick={()=>{if(dialog)change.mutate({data:{id:dialog.id,action:dialog.action,...(dialog.action==="rename"?{title:title.trim()}: {})}});}}>{change.isPending?"Saving…":dialog?.action==="rename"?"Save":"Delete"}</button></div></DialogContent></Dialog></>;
}
