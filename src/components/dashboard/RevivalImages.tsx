import ChatPlayground from "./RevivalChatPlayground";
import { useComposerHeight } from "./useComposerHeight";
import { VoiceQueryButton } from "./VoiceQueryButton";
import {useAssistantPreferences} from "./useAssistantPreferences";
import {useAuthUser} from "@/hooks/useAuthUser";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowUp, ChevronDown, Download, ImagePlus, Menu, Plus } from "lucide-react";
import { categoryStyles, imageCategoryNames, stylePrompt, styleTone, type ImageStyle } from "@/lib/revival-image-styles";
import { useRevivalChat } from "./RevivalChatContext";
import { RevivalNewChatIcon } from "./RevivalNewChatIcon";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { RevivalImageOptions, defaultImageOptions } from "./RevivalImageOptions";
import { DEFAULT_IMAGE_MODEL_NAME } from "@/lib/chat-image-options";
export default function RevivalImages() {
 const {user}=useAuthUser();const {preferences}=useAssistantPreferences(user?.id??"");
 const [started,setStarted]=useState<{prompt:string;files:File[]}|null>(null); const {setUploads,newChat,setActiveId,setHasChatContent}=useRevivalChat();
 const [category,setCategory]=useState("Featured"); const [active,setActive]=useState(1); const [prompt,setPrompt]=useState(""); const [photo,setPhoto]=useState<File|null>(null);
 const [options,setOptions]=useState(defaultImageOptions);
 const carousel=useRef<HTMLDivElement>(null); const picker=useRef<HTMLInputElement>(null); const drag=useRef({x:0,left:0,moved:false});
 const styles=categoryStyles(category); const selected=styles[active] ?? styles[0]!;
 const center=(i:number, smooth=true) => {const el=carousel.current; const card=el?.querySelectorAll<HTMLElement>(".style-card")[i];if(el&&card)el.scrollTo({left:card.offsetLeft-(el.clientWidth-card.offsetWidth)/2,behavior:smooth&&!matchMedia("(prefers-reduced-motion: reduce)").matches?"smooth":"auto"});};
 const choose=(i:number) => {setActive(i); center(i);};
 useEffect(()=>{center(1,false);},[category]);
 useEffect(()=>{const el=carousel.current;if(!el)return;const wheel=(e:WheelEvent)=>{e.preventDefault();el.scrollLeft+=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;};el.addEventListener("wheel",wheel,{passive:false});return()=>el.removeEventListener("wheel",wheel);},[]);
 const focusScrolledCard=() => {const el=carousel.current;if(!el)return;const centerX=el.scrollLeft+el.clientWidth/2;let nearest=0;let distance=Infinity;el.querySelectorAll<HTMLElement>(".style-card").forEach((card,i)=>{const d=Math.abs(card.offsetLeft+card.offsetWidth/2-centerX);if(d<distance){nearest=i;distance=d;}});setActive(nearest);};
 const submit=() => {if(!prompt.trim()&&!photo&&!selected.url)return;const draft=stylePrompt(prompt.trim() || (photo?"Restyle my photo.":"Create an original image."),category,selected);setActiveId(crypto.randomUUID());setHasChatContent(true);setStarted({prompt:`Create an image: ${draft}\nPreferred aspect ratio: ${options.ratio}. Preferred format: ${options.format}.`,files:photo?[photo]:[]});};
 const textBox=useComposerHeight(prompt);
 if(started)return <ChatPlayground initialPrompt={started.prompt} initialFiles={started.files}/>;
 return <section className="images-page image-gallery-page" style={styleTone(selected) as CSSProperties} aria-label="Image studio">
 <header className="gallery-header"><div><button className="icon-button gallery-open-sidebar" aria-label="Open sidebar" onClick={()=>window.dispatchEvent(new Event("jenvu:open-mobile-nav"))}><Menu size={22}/></button></div><div className="image-tabs" role="tablist" aria-label="Image creation categories">{[...imageCategoryNames,"By creators","Animate"].map(tab=><button key={tab} role="tab" aria-selected={category===tab} disabled={tab==="By creators"||tab==="Animate"} onClick={()=>{setCategory(tab);setActive(1);setPrompt("");}}>{tab}</button>)}</div><div className="gallery-header-side end"><Link to="/download" className="get-app"><Download size={16}/><span>Get app</span></Link><button className="icon-button" aria-label="New chat" onClick={()=>newChat()}><RevivalNewChatIcon/></button></div></header>
 <div className="gallery-stage"><div className="style-carousel" ref={carousel} role="group" aria-label="Image styles" tabIndex={0} onScroll={focusScrolledCard} onKeyDown={e=>{if(e.key==="ArrowRight"){e.preventDefault();choose(Math.min(styles.length-1,active+1));}if(e.key==="ArrowLeft"){e.preventDefault();choose(Math.max(0,active-1));}}} onPointerDown={e=>{drag.current={x:e.clientX,left:e.currentTarget.scrollLeft,moved:false};}} onPointerMove={e=>{if(e.pointerType!=="mouse"||e.buttons!==1)return;const dx=e.clientX-drag.current.x;if(Math.abs(dx)>6)drag.current.moved=true;if(drag.current.moved)e.currentTarget.scrollLeft=drag.current.left-dx;}} onClickCapture={e=>{if(drag.current.moved){drag.current.moved=false;e.preventDefault();e.stopPropagation();}}}><div className="style-carousel-track">{styles.map((item:ImageStyle,i:number)=><button key={item.handle} className={`style-card ${item.url?"":"start-card"} ${active===i?"selected":""}`} aria-pressed={active===i} aria-label={item.url?`Use ${item.name} style`:"Start with an idea or photo"} onClick={()=>choose(i)}>{item.url?<><img src={item.url} alt={`${item.name} style inspiration`} width={1104} height={1472} draggable={false} loading={i<=2?"eager":"lazy"} fetchPriority={i===1?"high":"low"}/><span className="style-card-label"><small>{item.tag.replace("Nova","Jenvu")}</small><strong>{item.name}</strong></span></>:<span className="start-card-body"><span className="start-card-icon"><ImagePlus size={22}/></span><strong>Start with an<br/>idea or photo</strong><small>Create with Jenvu Image</small></span>}</button>)}</div></div></div>
 <div className="gallery-composer"><form className="composer image-mode" onSubmit={e=>{e.preventDefault();submit();}}>
 <textarea ref={textBox} className="image-prompt" aria-label="Image prompt" placeholder="Start with an idea or photo" value={prompt} onChange={e=>setPrompt(e.target.value)} rows={1}/>
 <small className="text-xs" aria-label="Default image model">{DEFAULT_IMAGE_MODEL_NAME}</small>
 {photo&&<button type="button" className="attachment-chip" aria-label={`Remove ${photo.name}`} onClick={()=>setPhoto(null)}>{photo.name} ×</button>}
 <div className="composer-toolbar"><button className="icon-button" type="button" aria-label="Add photo" onClick={()=>picker.current?.click()}><Plus size={22}/></button><RevivalImageOptions value={options} onChange={setOptions}/><div className="gallery-send-tools"><DropdownMenu modal={false}><DropdownMenuTrigger asChild><button type="button" className="restyle-style" aria-label="Choose image style">{selected.name}<ChevronDown size={15}/></button></DropdownMenuTrigger><DropdownMenuContent className="revival-style-menu">{styles.map((style,i)=><DropdownMenuItem key={style.handle} onSelect={()=>choose(i)}>{style.url&&<img src={style.url} alt="" width={28} height={36}/>}<span>{style.name}</span></DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu><VoiceQueryButton onText={setPrompt} language="en-US"/><button className="send-button" aria-label="Continue image in Chat" disabled={!selected.url&&!photo&&!prompt.trim()}><ArrowUp size={20}/></button></div></div><input type="file" accept="image/*" ref={picker} hidden onChange={e=>setPhoto(e.target.files?.[0]??null)}/></form></div>
 </section>;
}
