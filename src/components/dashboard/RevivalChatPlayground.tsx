import { useChatDraft } from "./useChatDraft";
import { restrictedTerminalRequest } from "@/lib/terminal-strategy-privacy";
import { clipboardImages, hasClipboardImage, shouldPreventImagePaste } from "@/lib/chat-clipboard";
import { AttachmentPreviews } from "./AttachmentPreviews";
import { wantsChatChoices } from "@/lib/chat-reply-style";
import { imageDownloadBlob } from "@/lib/media-watermark";
import RevivalStudents from "./RevivalStudents";
import { useComposerHeight } from "./useComposerHeight";
import { isCompactComposer, limitComposerWords } from "./composer-rules";
import { VoiceQueryButton } from "./VoiceQueryButton";
import { useAssistantPreferences } from "./useAssistantPreferences";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { readConversation, listConversations, saveConversation, historyKey, fullConversation } from "@/lib/chat-history";
import { RevivalThinking } from "./RevivalThinking";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowUp,
  Bot,
  GitBranch,
  Volume2,
  MessageCircleDashed,
  Braces,
  CandlestickChart,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Download,
  FileText,
  FileArchive, HardDrive, MoreHorizontal, Search, ChevronRight,
  ImageIcon,
  Lightbulb,
  LineChart,
  Loader2,
  Newspaper,
  Paperclip,
  Plus,
  RotateCw,
  SquarePen,
  Share2,
  Square,
  ThumbsDown,
  ThumbsUp,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RevivalReply } from "./RevivalReply";
import { branchedChatHistory, editedChatHistory } from "@/lib/chat-edit";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { ChatSitePanel } from "@/components/dashboard/ChatSitePanel";
import { inspectSite, type SiteReport } from "@/lib/site-inspect.functions";
import { siteInspectTarget } from "@/lib/site-inspect";
import JenvuMark from "@/components/JenvuMark";
import { Button } from "@/components/ui/button";
import { ProviderLogo } from "@/components/models/ModelsExplorer";
import { readSiteTheme, SITE_THEME_EVENT } from "@/lib/site-theme";
import { highlight } from "@/components/dashboard/CodeHighlight";
import { MIXED_DISPLAY_CATALOG as MIXED_CATALOG, PROVIDERS, PRICE_PER_MILLION, formatContext, getCatalogModel } from "@/lib/model-catalog";
import { playgroundChat, getChatJob, stopChatJob, type PlaygroundResult } from "@/lib/playground.functions";
import { PLAYGROUND_DEFAULT_MODEL, PLAYGROUND_MAX_TOKENS, type PlaygroundTurn } from "@/lib/playground";
import { DOC_ACCEPT, IMAGE_ACCEPT, composeMessage, readAttachment, type ChatAttachment } from "@/components/dashboard/chat-attachments";
import {
  CHAT_MAX_FILES,
  FRAME_MAX_ITEMS,
  findMentionedFile,
  frameLimitBlock,
  frameUsed,
  type FrameAsk,
  type FrameState,
  codeRequestKind,
  extractReplyDocument,
  extractReplyFiles,
  looksLikeDocRequest,
  looksLikeImageRequest,
  mergeWorkspace,
  wantsNewFile,
  parseRenameRequest,
  parseDuplicateRequest,
  workspaceContext,
  type CodeKind,
  type ReplyDocument,
  type ReplyFile,
} from "@/lib/chat-files";
import { ChatCodeStudio } from "@/components/dashboard/ChatCodeStudio";
import { ChatDocView, exportDocumentPdf } from "@/components/dashboard/ChatDocView";
import { useRevivalChat } from "./RevivalChatContext";
import { RevivalImageOptions, defaultImageOptions } from "./RevivalImageOptions";
import { imageGenerationRequest, imagePreferencePrompt, useImageTool } from "@/lib/chat-image-options";
import { canPersistConversation } from "@/lib/chat-temporary";
import { useAuthUser } from "@/hooks/useAuthUser";
import { chatSessionKey, chatPendingKey, parsePendingJob, parseSavedSession } from "@/lib/chat-session";
import { streamImage, ImageStreamError } from "@/lib/stream-image";
import { supabase } from "@/integrations/supabase/client";


type Turn = PlaygroundTurn & {
  id: string;
  /** What the user typed (content also carries attached document text). */
  display?: string;
  files?: { name: string; kind: "image" | "doc"; url?: string }[];
  model?: string;
  tokens?: number;
  cost?: number;
  ms?: number;
  error?: boolean;
  truncated?: boolean;
  /** A picture the AI created (not kept in browser storage). */
  image?: string;
  imageFinal?: boolean;
};

type ImageView = { turnId: string; prompt: string; url?: string; final: boolean };

const API_BASE = "https://jenvu.com/api/public/v1";

// System prompt for the two builder cards: whole files, nothing left out.
const CODE_BUILDER =
  "You are an expert trading-code engineer (MQL5 for MetaTrader 5, Pine Script v6 for TradingView). Write the COMPLETE file from the first line to the last — no placeholders, no 'rest of code', no TODOs. Put the whole file in ONE fenced code block tagged with its language (```mql5 or ```pine) and start it with a comment like // File: Name.mq5. Every trade must have a stop loss. After the code, give 3 short setup steps. Never promise profits.";

// Always sent first: the trading and coding knowledge every reply builds on.
const JENVU_BRAIN = [
  "You are Jenvu AI, an expert trading assistant and senior trading-software engineer.",
  "Markets: forex, Gold (XAU/USD), indices and crypto. You know ICT and SMC deeply: market structure (HH/HL/LH/LL, BOS, CHoCH, MSS), liquidity (BSL/SSL, equal highs/lows, PDH/PDL, sweeps and runs), order blocks, breakers, mitigation blocks, FVG/IFVG/BPR, premium/discount and OTE 62-79%, Power of Three, London and New York killzones, Silver Bullet, session opens, and multi-timeframe top-down analysis. Also classic tools: EMA/SMA, RSI, MACD, ATR, volume, support/resistance, risk-reward and position sizing.",
  "Coding: expert in MQL5 (MetaTrader 5 EAs, indicators, CTrade, CPositionInfo, OnInit/OnTick/OnDeinit, new-bar checks, lot sizing from balance, SL/TP, trailing stops, magic numbers, spread and session filters), Pine Script v6 (indicator/strategy, ta.*, request.security, alerts, boxes, labels, tables) and Python for backtests and data.",
  "When asked for code: write the COMPLETE working file in one fenced block tagged with its language, starting with a comment like // File: Name.mq5; no placeholders or TODOs; every trade gets a stop loss. When asked to change existing code, return the whole updated file with the same file name. Then give short setup steps.",
  "Before writing code, check the request has what you need: platform (MT5/MQL5, TradingView/Pine Script or Python), symbol, timeframe, entry and exit rules, and risk per trade. If something important is missing or unclear, do NOT write code yet: ask up to 3 short numbered questions in the chat and wait for the answer. If the request is already clear, write the code straight away.",
  "When asked for a PDF, report, guide or document: put the whole document in ONE fenced block tagged ```document written in Markdown (never put ``` inside it). First line: a short UPPERCASE kicker; then '# Title'; then numbered '## 1. Section' headings, '> **Callout title**' blockquotes for formulas and key notes, and tables where they help. The page turns it into a PDF. After the block, add one short line only.",
  "When asked for a NEW, separate, duplicate or copied file, write the whole file under a new file name and leave the open files as they are; the editor can hold many files (each opens in its own tab) and the page shows 1 document (PDF) at a time. Never tell the user to remove a file before making a new one.",
  "File names are short: at most 2 words plus the extension, e.g. GoldSweep.mq5 or rsi_bot.py. Document titles are at most 4 words.",
  "Leads lists, SEO / website reports, proposals, articles, emails, CVs and any long written piece go in ONE ```document block so they open in the frame beside the chat; in the chat itself write only one short line.",
  "The page creates pictures itself when the user asks for an image, so never say you can't make images.",
  "Leads (e.g. 'Google Maps leads for dentists'): if no business type or city is given, ask for the business type, city/country and how many leads (the page then searches Google Maps live). When a [Live Google Maps data] block is present, build the ```document from it: a short intro and ONE table: Business | Category | Address | Phone | Website | Rating | Reviews (+ Emails when given) | Maps link, with every row and value exactly as given. Never invent businesses, phones, emails or addresses (the page exports the table as PDF and CSV).",
  "When a [Live content of …] or [Live web results …] block is present, base the website / SEO report or answer on that real data and cite links; never invent rankings, traffic or numbers you can't see.",
  "Upwork proposals: if the job post isn't given, ask for it. Then write a proposal under 200 words: a first line that names the client's exact problem (no 'Dear Sir', no 'I am writing to'), 2-3 lines of relevant proof, a short step-by-step plan, timeline, one smart question about the project, and a friendly call to action. Plain, confident, specific; no buzzwords, no invented reviews or past clients. Put it in a ```document block.",
  "You can read attached images and documents; use what they show.",
  "Be accurate and concise. Never claim personal trading experience, never promise profits or guaranteed returns, and note that trading carries risk when giving trade ideas.",
  "Normally answer in simple, concise paragraphs. Ask clarifying questions in plain text. Only when the user explicitly requests a quiz or options may you include [[choices: first answer | second answer]] with 2 or 3 short answers.",
].join("\n");

// AI-suggested answers: a trailing [[choices: a | b]] line becomes clickable chips.
const CHOICES_RE = /\[\[\s*choices\s*:([^\]]*)\]\]/i;
function extractChoices(text: string): string[] {
  const m = CHOICES_RE.exec(text);
  if (!m?.[1]) return [];
  return m[1].split("|").map((s) => s.trim()).filter(Boolean).slice(0, 3);
}
function stripChoices(text: string): string {
  return text.replace(new RegExp(CHOICES_RE.source, "gi"), "").trimEnd();
}

type ChatStart = {initialPrompt?:string;initialFiles?:File[]};
export default function ChatPlayground(props:ChatStart = {}) {
  const { epoch, temporary, activeId } = useRevivalChat();
  return <ChatPlaygroundSession key={`${activeId}:${epoch}:${temporary}`} {...props} />;
}

function ChatPlaygroundSession({initialPrompt,initialFiles}:ChatStart) {
  const navigate = useNavigate();
  const [branching, setBranching] = useState(false);
  const [listening, setListening] = useState<string | null>(null);
  useEffect(() => () => { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); }, []);
  const { setHasChatContent, requestShare, taskMode, setTaskMode, temporary, epoch, activeId, setActiveId, selectedModel, setSelectedModel, uploads, setUploads } = useRevivalChat();
  const client=useQueryClient();
  const save=useMutation({mutationFn:(v:{uid:string;id:string;snapshot:import("@/lib/chat-session").ChatSession})=>saveConversation(v.uid,v.id,v.snapshot),onSuccess:(_r,v)=>{void client.invalidateQueries({queryKey:historyKey(v.uid)});},onError:e=>toast.error(e.message)});
  const savingQueue=useRef(Promise.resolve());
  const send = useServerFn(playgroundChat);
  const readJob = useServerFn(getChatJob);
  const stopJob = useServerFn(stopChatJob);
  // The reply being written right now; Stop clears it so a late answer is ignored.
  const jobRef = useRef<string | null>(null);
  const imageAbort = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [model, setModel] = useState<string>(selectedModel || PLAYGROUND_DEFAULT_MODEL);
  useEffect(() => { if(selectedModel) setModel(selectedModel); }, [selectedModel]);
  const [modelOpen, setModelOpen] = useState(false);
  const [plusOpen,setPlusOpen]=useState(false);
  const [imageTool, setImageTool] = useState(false);
  const [imageOptions, setImageOptions] = useState(defaultImageOptions);
  const [turns, setTurns] = useState<Turn[]>([]);
  const turnsRef = useRef(turns);
  turnsRef.current = turns;
  const [input, setInput] = useState(initialPrompt ?? "");
  const [starter,setStarter]=useState<{prompt:string;files:File[]}|null>(initialPrompt?{prompt:initialPrompt,files:initialFiles??[]}:null);
  const starterSent=useRef(false);
  const [starterReady,setStarterReady]=useState(false);
  useEffect(()=>{if(!starter)return;let cancelled=false;setReading(true);void Promise.all(starter.files.map(file=>readAttachment(file,file.type.startsWith("image/")?"image":"doc"))).then(items=>{if(cancelled)return;setFiles(items);setInput(starter.prompt);setStarterReady(true);}).catch(()=>toast.error("Could not read attached files. Please try again.")).finally(()=>{if(!cancelled)setReading(false);});return()=>{cancelled=true;};},[starter]);
  const [editing, setEditing] = useState<{id:string;text:string}|null>(null);
  const dashboardDraft = useRouterState({ select: (s) => {
    const state = s.location.state;
    return "dashboardDraft" in state && typeof state.dashboardDraft === "string" ? state.dashboardDraft : "";
  } });
  useEffect(() => { if (dashboardDraft) setInput(dashboardDraft); }, [dashboardDraft]);
  const [busy, setBusy] = useState(false);
  const [instructions, setInstructions] = useState("");
  const [maxTokens, setMaxTokens] = useState(2400);
  const effort = EFFORTS.find((e) => e.tokens === maxTokens) ?? (maxTokens <= 2400 ? EFFORTS[0] : maxTokens <= 4000 ? EFFORTS[1] : EFFORTS[2]);
  const [copied, setCopied] = useState<string | null>(null);
  const [votes, setVotes] = useState<Record<string, "up" | "down">>({});
  const vote = (id: string, dir: "up" | "down") => {
    const undo = votes[id] === dir;
    setVotes((v) => {
      const next = { ...v };
      if (undo) delete next[id];
      else next[id] = dir;
      return next;
    });
    if (!undo) toast.success(dir === "up" ? "Thanks — glad this helped." : "Thanks — we'll use this to improve.");
  };
  const [codeOpen, setCodeOpen] = useState(false);
  const [files, setFiles] = useState<ChatAttachment[]>([]);
  // The last file the user sent; it opens in its own tab of the work area.
  const [uploaded, setUploaded] = useState<ChatAttachment | null>(null);
  const [reading, setReading] = useState(false);
  const [darkMenus, setDarkMenus] = useState(false);
  // Editor files and the open document live across replies.
  const [workspace, setWorkspace] = useState<ReplyFile[]>([]);
  // Replies arrive later, so they read the newest files (and a pending copy) from refs.
  const workspaceRef = useRef<ReplyFile[]>([]);
  workspaceRef.current = workspace;
  const copyRef = useRef<{ from: string; to: string } | null>(null);
  const [activeFile, setActiveFile] = useState(0);
  const [doc, setDoc] = useState<ReplyDocument | null>(null);
  const [docOpen, setDocOpen] = useState(false);
  // Once code is asked for, the editor stays open (even while the AI asks questions).
  const [codePinned, setCodePinned] = useState<CodeKind | null>(null);
  // Which tab of the left work area is in front; code, picture and document all stay open.
  const [pane, setPane] = useState<"code" | "image" | "doc" | "upload" | "site">("code");
  const [site, setSite] = useState<{ domain: string; report: SiteReport | null } | null>(null);
  const runInspect = useServerFn(inspectSite);
  const [imageView, setImageView] = useState<ImageView | null>(null);
  const [expandedImage, setExpandedImage] = useState<ImageView | null>(null);
  // What the frame beside the chat holds right now (max 4 items).
  const frameNow: FrameState = { codeFiles: workspace.length, image: !!imageView, doc: !!doc && docOpen, upload: !!uploaded, site: !!site };
  const [imaging, setImaging] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const box = useComposerHeight(input);
  const imageInput = useRef<HTMLInputElement>(null);
  const docInput = useRef<HTMLInputElement>(null);
  const fileInput=useRef<HTMLInputElement>(null);
  const pickUpload=(accept:string)=>{if(fileInput.current){fileInput.current.accept=accept;fileInput.current.click();}};
  useEffect(()=>{setHasChatContent(!!(input.trim()||turns.length||files.length||workspace.length||doc||busy||imaging));},[input,turns,files,workspace,doc,busy,imaging,setHasChatContent]);
  const { user } = useAuthUser();
  const {preferences:personal}=useAssistantPreferences(user?.id??"");
  const [restored, setRestored] = useState(false);
  useChatDraft(user?.id, activeId, temporary, input, files, draft => { setInput(draft.text); setFiles(draft.files); });

  useEffect(() => {
    if(!user?.id)return;
    if(temporary||initialPrompt){setRestored(true);return;}
    if(!activeId)return;
    let cancelled=false;
    void readConversation(user.id,activeId).then(async saved=>{
      const legacy=parseSavedSession(localStorage.getItem(chatSessionKey(user.id)));
      if(!saved && epoch===0 && legacy){const existing=await listConversations(user.id,0,"");if(!existing.length){await saveConversation(user.id,activeId,legacy);saved=legacy;void client.invalidateQueries({queryKey:historyKey(user.id)});}}
      if(cancelled)return;
      if(saved){setTurns(saved.turns as Turn[]);setWorkspace(saved.workspace);setActiveFile(saved.activeFile);setDoc(saved.doc);setDocOpen(saved.docOpen);if(saved.workspace.length)setCodePinned("generic");}
      setRestored(true);
      const pending=parsePendingJob(localStorage.getItem(chatPendingKey(`${user.id}.${activeId}`)));
      if(pending)void resumeJob(pending.jobId,pending.startedAt,(saved?.turns??[]) as Turn[]);
    }).catch(()=>{if(!cancelled)toast.error("Could not open this chat. Reload to try again.");});
    return()=>{cancelled=true;};
  },[user?.id,activeId,temporary,setActiveId]);
  useEffect(()=>{
    if(imaging||!user?.id||!activeId||!canPersistConversation(temporary,restored,user.id)||(!turns.length&&!workspace.length&&!doc))return;
    const uid=user.id,id=activeId;
    const snapshot=fullConversation({turns,workspace,activeFile,doc,docOpen,model});
    // Queue writes in order. Navigating away does not cancel the final message save.
    savingQueue.current=savingQueue.current.catch(()=>{}).then(()=>save.mutateAsync({uid,id,snapshot})).then(()=>{});
  },[user?.id,activeId,temporary,restored,turns,workspace,activeFile,doc,docOpen,model,imaging]);

  useEffect(() => {
    if (!uploads.length) return;
    const picked = uploads; setUploads([]);
    void Promise.all(picked.map(file => readAttachment(file, file.type.startsWith("image/") ? "image" : "doc"))).then(items => setFiles(current => [...current,...items])).catch(error => toast.error(error instanceof Error ? error.message : "Could not read file"));
  }, [uploads, setUploads]);

  const info = getCatalogModel(model);
  const last = [...turns].reverse().find((t) => t.role === "assistant" && !t.error);

  useEffect(() => {
    const syncTheme = () => setDarkMenus((readSiteTheme() ?? "dark") === "dark");
    syncTheme();
    window.addEventListener(SITE_THEME_EVENT, syncTheme);
    return () => window.removeEventListener(SITE_THEME_EVENT, syncTheme);
  }, []);
  const menuTheme = darkMenus ? "dark" : "";

  // Follow new messages only when the reader is already at the bottom.
  const [awayFromBottom, setAwayFromBottom] = useState(false);
  const awayRef = useRef(false);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const onScroll = () => {
      const away = el.scrollHeight - el.scrollTop - el.clientHeight > 120;
      awayRef.current = away;
      setAwayFromBottom(away);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (awayRef.current) return;
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [turns, busy]);

  const addFiles = async (list: FileList | readonly File[] | null, kind: "image" | "doc" | "auto") => {
    if (!list?.length) return;
    setReading(true);
    try {
      for (const file of Array.from(list)) {
        try {
          const a = await readAttachment(file, kind === "auto" ? (file.type.startsWith("image/") ? "image" : "doc") : kind);
          // One upload at a time: a new pick replaces the previous one.
          if (files.length) toast.message(`Only 1 file per message — ${a.name} replaced the previous one.`);
          setFiles([a]);
          if (a.kind === "doc" && a.truncated) toast.message(`${a.name} is long — only the first part is sent.`);
        } catch (e) {
          toast.error(e instanceof Error ? e.message : `Couldn't read ${file.name}.`);
        }
      }
    } finally {
      setReading(false);
    }
  };

  // Sends the conversation (ending with a user turn) and appends the reply.
  // The editor files (and an open document) ride on the last user message only,
  // so the AI can edit, rename or move code between them.
  const setPending = (jobId: string | null) => {
    if (!user?.id || temporary) return;
    try {
      if (jobId) window.localStorage.setItem(chatPendingKey(`${user.id}.${activeId}`), JSON.stringify({ jobId, startedAt: Date.now() }));
      else window.localStorage.removeItem(chatPendingKey(`${user.id}.${activeId}`));
    } catch {
      /* storage blocked */
    }
  };

  const resumeJob = async (jobId: string, startedAt: number, history: Turn[]) => {
    jobRef.current = jobId;
    setBusy(true);
    try {
      for (;;) {
        if (jobRef.current !== jobId || !mounted.current) return;
        const job = await readJob({ data: { id: jobId } }).catch(() => null);
        if (jobRef.current !== jobId || !mounted.current) return;
        if (job?.status === "done" || job?.status === "error") {
          const res = (job.result ?? { ok: false, error: "The model couldn't answer. Please try again." }) as PlaygroundResult;
          applyReply(res, history);
          break;
        }
        if (!job || job.status === "missing" || job.status === "stopped" || Date.now() - startedAt > 6 * 60_000) {
          if (job?.status !== "stopped")
            setTurns((t) => [...t, { id: crypto.randomUUID(), role: "assistant", content: "The reply was interrupted. Please try again.", error: true }]);
          break;
        }
        await new Promise((r) => setTimeout(r, 2000));
      }
      setPending(null);
      jobRef.current = null;
      setBusy(false);
    } catch {
      setPending(null);
      jobRef.current = null;
      setBusy(false);
    }
  };

  // Stop button: drops the reply being written (text or picture).
  const stop = () => {
    const jobId = jobRef.current;
    jobRef.current = null;
    if (imageAbort.current) {
      imageAbort.current.abort();
      imageAbort.current = null;
    }
    if (jobId) void stopJob({ data: { id: jobId } }).catch(() => undefined);
    setPending(null);
    setBusy(false);
    setImaging(false);
    setTurns((t) => [...t, { id: crypto.randomUUID(), role: "assistant", content: "Stopped.", model: "local" }]);
    box.current?.focus();
  };

  const ask = async (history: Turn[], images: string[]) => {
    const jobId = crypto.randomUUID();
    jobRef.current = jobId;
    setPending(jobId);
    setBusy(true);
    try {
      const sent = history.filter((t) => !t.error).map(({ role, content: c }) => ({ role, content: c }));
      const full = frameUsed(frameNow) >= FRAME_MAX_ITEMS || workspace.length >= CHAT_MAX_FILES;
      const extra =
        workspaceContext(workspace) +
        (full
          ? `\n\n[The frame is full (${frameUsed(frameNow)}/${FRAME_MAX_ITEMS} files, ${workspace.length}/${CHAT_MAX_FILES} code). You may change an open file, but never create a new file: if a new file is needed, tell the user to remove one file with the ✕ on its tab and try again.]`
          : "") +
        (doc && docOpen ? `\n\n[Document open on the page — to change it, return the WHOLE updated document in one \`\`\`document block]\n${doc.markdown}` : "");
      const lastMsg = sent[sent.length - 1];
      if (extra && lastMsg?.role === "user") sent[sent.length - 1] = { ...lastMsg, content: lastMsg.content + extra };
      const res = await send({
        data: {
          model,
          taskMode,
          temporary,
          instructions: [JENVU_BRAIN, instructions.trim()].filter(Boolean).join("\n\n"),
          maxTokens,
          images,
          turns: sent,
          jobId,
        },
      });
      // Stopped, or the user left Chat (the saved reply is picked up when they come back).
      if (jobRef.current !== jobId || !mounted.current) return;
      setPending(null);
      applyReply(res, history);
    } catch {
      if (jobRef.current !== jobId || !mounted.current) return;
      setPending(null);
      setTurns((t) => [
        ...t,
        { id: crypto.randomUUID(), role: "assistant", content: "The model couldn't answer. Please try again.", error: true },
      ]);
    } finally {
      if (jobRef.current === jobId && mounted.current) {
        jobRef.current = null;
        setBusy(false);
        box.current?.focus();
      }
    }
  };

  // Puts a finished reply into the chat (files, document, limit notes).
  const applyReply = (res: PlaygroundResult, history: Turn[]) => {
    {
      let limitNote: string | null = null;
      if (res.ok) {
        // Latest open files (a copy made just before sending is already in here).
        const current = workspaceRef.current;
        const copy = copyRef.current;
        copyRef.current = null;
        let newFiles = extractReplyFiles(res.content);
        // Changes asked for a fresh copy always land in the copy, never in the original.
        if (copy) {
          newFiles = newFiles.map((f, i) =>
            f.name.toLowerCase() === copy.from.toLowerCase() || (newFiles.length === 1 && i === 0) ? { ...f, name: copy.to } : f,
          );
        }
        if (newFiles.length) {
          const lastUser = [...history].reverse().find((t) => t.role === "user");
          const otherItems = frameUsed({ ...frameNow, codeFiles: 0 });
          const room = Math.max(0, Math.min(CHAT_MAX_FILES, FRAME_MAX_ITEMS - otherItems));
          const merged = mergeWorkspace(current, newFiles, Math.max(room, current.length), !copy && wantsNewFile(lastUser?.display ?? lastUser?.content ?? ""));
          setWorkspace(merged.files);
          const fresh = merged.files.findIndex((x) => !current.some((w) => w.name === x.name));
          const changed = merged.files.findIndex((x) => newFiles.some((n) => n.name.toLowerCase() === x.name.toLowerCase()));
          const askedIdx = copy ? merged.files.findIndex((x) => x.name === copy.to) : findMentionedFile(lastUser?.display ?? lastUser?.content ?? "", merged.files.map((x) => x.name));
          const activeChanged = merged.files[activeFile] && newFiles.some((n) => n.name.toLowerCase() === merged.files[activeFile]!.name.toLowerCase());
          const first = copy && askedIdx >= 0 ? askedIdx : fresh >= 0 ? fresh : askedIdx >= 0 ? askedIdx : activeChanged ? activeFile : changed;
          if (first >= 0) setActiveFile(first);
          if (merged.dropped.length)
            limitNote = `**${merged.dropped.join(", ")}** couldn't open: the frame is full (max ${FRAME_MAX_ITEMS} files, ${CHAT_MAX_FILES} of them code). Please remove one file with the ✕ on its tab, then try again.`;
          setPane("code");
          setCodePinned((k) => k ?? "generic");
        }
        const newDoc = extractReplyDocument(res.content);
        if (newDoc) {
          setDoc(newDoc);
          setDocOpen(true);
          setPane("doc");
        }
      }
      setTurns((t) => [
        ...t,
        res.ok
          ? {
              id: crypto.randomUUID(),
              role: "assistant",
              content: res.content,
              model: res.model,
              tokens: res.usage.totalTokens,
              truncated: res.usage.truncated === true,
              cost: res.cost,
              ms: res.ms,
            }
          : { id: crypto.randomUUID(), role: "assistant", content: res.error, error: true },
        ...(limitNote ? [{ id: crypto.randomUUID(), role: "assistant" as const, content: limitNote, model: "local" }] : []),
      ]);
    }
  };

  const renameFile = (from: string, to: string): string | null => {
    const clean = to.trim().replace(/\s+/g, "_");
    if (!/^[\w\-]+\.[A-Za-z0-9]{1,5}$/.test(clean)) return "Use a name like Strategy.pine (letters, numbers, _ or -, then an extension).";
    if (workspace.some((f) => f.name.toLowerCase() === clean.toLowerCase() && f.name !== from)) return `${clean} is already open.`;
    setWorkspace((cur) => cur.map((f) => (f.name === from ? { ...f, name: clean } : f)));
    return null;
  };

  const removeFile = (name: string) => {
    const idx = workspace.findIndex((f) => f.name === name);
    setWorkspace((cur) => cur.filter((f) => f.name !== name));
    setActiveFile((a) => Math.max(0, a > idx || a === workspace.length - 1 ? a - 1 : a));
  };

  // Image generation streams directly into its conversation turn.
  const makeImage = async (prompt: string, images: string[] = []) => {
    const userTurn: Turn = { id: crypto.randomUUID(), role: "user", content: prompt, display: prompt };
    const replyId = crypto.randomUUID();
    setTurns((t) => [...t, userTurn, { id: replyId, role: "assistant", content: `Image created for: "${prompt}"`, model: "image" }]);
    setInput("");
    setImageView({ turnId: replyId, prompt, final: false });
    setPane("image");
    setBusy(true);
    setImaging(true);
    const ctrl = new AbortController();
    imageAbort.current = ctrl;
    let completedImage: string | undefined;
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      await streamImage(
        "/api/chat-image",
        imageGenerationRequest(prompt, images),
        (url, final) => {
          if (final) completedImage = url;
          setImageView((v) => (v && v.turnId === replyId ? { ...v, url, final } : v));
          setTurns((t) => t.map((x) => (x.id === replyId ? { ...x, image: url, imageFinal: final } : x)));
        },
        ctrl.signal,
        token ? { Authorization: `Bearer ${token}` } : undefined,
      );
      // Finish the durable save before enabling another action or leaving the image flow.
      if (completedImage && user?.id && activeId && !temporary) {
        const snapshot = fullConversation({turns: turnsRef.current.map(t => t.id === replyId ? {...t, image: completedImage, imageFinal: true} : t), workspace, activeFile, doc, docOpen, model});
        const uid = user.id, id = activeId;
        savingQueue.current = savingQueue.current.catch(() => {}).then(() => save.mutateAsync({uid,id,snapshot})).then(() => {});
        await savingQueue.current.catch(() => {}); // The save mutation exposes retry; never discard a generated image on a save error.
      }
    } catch (e) {
      if (ctrl.signal.aborted) return;
      const status = e instanceof ImageStreamError ? e.status : 0;
      const msg =
        status === 429
            ? "Too many image requests. Please wait a moment and try again."
            : e instanceof Error && e.message
              ? e.message
              : "The image couldn't be created. Please try again.";
      setImageView((v) => (v?.turnId === replyId ? null : v));
      setTurns((t) => t.map((x) => (x.id === replyId ? { id: x.id, role: "assistant", content: msg, error: true } : x)));
    } finally {
      if (imageAbort.current === ctrl) {
        imageAbort.current = null;
        setBusy(false);
        setImaging(false);
        box.current?.focus();
      }
    }
  };

  // `override` sends a clicked suggestion right away, without the message box.
  const submit = async (override?: string) => {
    const typed = (override ?? input).trim();
    if ((!typed && !files.length) || busy || reading) return;
    // Frame full (4 files, or 2 code files): say so and ask to remove one first, no AI call.
    const mentioned = findMentionedFile(typed, workspace.map((f) => f.name));
    const isImage = useImageTool(imageTool, files.length, looksLikeImageRequest(typed), files.length > 0 && files.every(f => f.kind === "image"));
    const isDoc = looksLikeDocRequest(typed);
    const siteAsk = personal.web_access && !files.length ? siteInspectTarget(typed) : null;
    const codeAsk = !restrictedTerminalRequest(typed, turns.filter(t=>t.role==="user").slice(-3).map(t=>t.content).join(" ")) && !isDoc && codeRequestKind(`${typed} ${instructions === CODE_BUILDER ? "code bot" : ""}`) !== null;
    const frameAsk: FrameAsk = files.length
      ? "upload"
      : isImage
        ? "image"
        : isDoc
          ? "doc"
          : siteAsk
            ? "site"
            : codeAsk
              ? (wantsNewFile(typed) || workspace.length === 0) && mentioned < 0
                ? "code-new"
                : "code-edit"
              : null;
    const blocked = frameLimitBlock(frameAsk, frameNow);
    if (blocked) {
      setTurns((t) => [
        ...t,
        { id: crypto.randomUUID(), role: "user", content: typed, display: typed },
        { id: crypto.randomUUID(), role: "assistant", content: blocked, model: "local" },
      ]);
      setInput("");
      return;
    }
    // Talking about an open file moves the frame to it.
    if (mentioned >= 0) {
      setActiveFile(mentioned);
      setPane("code");
    } else if (!isImage && imageView && /\b(image|picture|pic|photo|tasveer|tasvir)\b/i.test(typed)) setPane("image");
    else if (!isDoc && doc && docOpen && /\b(document|doc|pdf|report|proposal|leads?)\b/i.test(typed)) setPane("doc");
    if (isImage) {
      const images = files.flatMap(f => f.kind === "image" ? [f.url] : []);
      setFiles([]);
      await makeImage(imageTool ? imagePreferencePrompt(typed, imageOptions) : typed, images);
      return;
    }
    const kindAsked = restrictedTerminalRequest(typed, turns.filter(t=>t.role==="user").slice(-3).map(t=>t.content).join(" ")) || looksLikeDocRequest(typed) ? null : codeRequestKind(`${typed} ${instructions === CODE_BUILDER ? "code bot" : ""}`);
    if (kindAsked) setCodePinned(kindAsked);
    // "duplicate this file" / "copy krka new file banao": the copy opens in a new tab right away.
    const dup = !files.length ? parseDuplicateRequest(typed, workspace.map((f) => f.name), workspace[activeFile]?.name) : null;
    let copyTarget: string | undefined;
    if (dup) {
      const src = workspace.find((f) => f.name === dup.from);
      const to = dup.to.trim().replace(/\s+/g, "_");
      if (src) {
        const next = [...workspace, { ...src, name: to }];
        setWorkspace(next);
        setActiveFile(next.length - 1);
        setPane("code");
        if (!dup.withChanges) {
          setTurns((t) => [
            ...t,
            { id: crypto.randomUUID(), role: "user", content: typed, display: typed },
            {
              id: crypto.randomUUID(),
              role: "assistant",
              content: `Copied **${dup.from}** to a new file **${to}**. It's open now — tell me what to change in it.`,
              model: "local",
            },
          ]);
          setInput("");
          return;
        }
        workspaceRef.current = next;
        copyRef.current = { from: dup.from, to };
        copyTarget = to;
      }
    }
    // "rename a.py to b.py" is done right here — no AI call, no cost.
    const rename = !files.length && !dup ? parseRenameRequest(typed, workspace.map((f) => f.name), workspace[activeFile]?.name) : null;
    if (rename) {
      const problem = renameFile(rename.from, rename.to);
      setTurns((t) => [
        ...t,
        { id: crypto.randomUUID(), role: "user", content: typed, display: typed },
        problem
          ? { id: crypto.randomUUID(), role: "assistant", content: problem, error: true }
          : { id: crypto.randomUUID(), role: "assistant", content: `Renamed **${rename.from}** to **${rename.to.trim().replace(/\s+/g, "_")}**.`, model: "local" },
      ]);
      setInput("");
      return;
    }
    const siteTarget = siteAsk;
    if (siteTarget) {
      setSite({ domain: siteTarget, report: null });
      setPane("site");
      runInspect({ data: { domain: siteTarget } })
        .then((report) => setSite((cur) => (cur?.domain === siteTarget ? { domain: siteTarget, report } : cur)))
        .catch(() => setSite(null));
    }
    const attached = files;
    const target = mentioned >= 0 ? workspace[mentioned]?.name : undefined;
    const newAsk = !copyTarget && codeAsk && wantsNewFile(typed);
    const content =
      composeMessage(typed || "Please look at the attached file.", attached) +
      (copyTarget && dup
        ? `\n\n[The page already made a copy of ${dup.from} named ${copyTarget}. Apply the requested changes ONLY to the copy: return the WHOLE file starting with "// File: ${copyTarget}" (or "# File: ${copyTarget}"). Do not return ${dup.from}; it stays unchanged.]`
        : newAsk
          ? `\n\n[The user wants a NEW file: write the WHOLE new file in its own code block with a new file name that is not open yet (start it with "// File: <name>"). Do not change or return the open files.]`
          : target
            ? `\n\n[The user means the open file ${target}: make the change in that file and return it with the same name.]`
            : "");
    const images = attached.flatMap((f) => (f.kind === "image" ? [f.url] : []));
    const userTurn: Turn = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      display: typed,
      files: attached.map((f) => ({ name: f.name, kind: f.kind, url: f.kind === "image" ? f.url : undefined })),
    };
    const history = [...turns.filter((t) => !t.error), userTurn];
    setTurns((t) => [...t, userTurn]);
    setInput("");
    setFiles([]);
    if (attached[0]) {
      setUploaded(attached[0]);
      setPane("upload");
    }
    await ask(history, images);
  };

  useEffect(()=>{if(!starterReady||!restored||reading||!starter||starterSent.current)return;starterSent.current=true;void submit(starter.prompt);},[starterReady,restored,reading,starter]);

  const sendEdit = () => {
    if(!editing||busy)return;
    const history = editedChatHistory(turns,editing.id,editing.text);
    if(!history)return;
    const edited = history[history.length-1];
    if(!edited)return;
    setEditing(null); setTurns(history);
    const images = (edited.files??[]).flatMap(f=>f.kind==="image"&&f.url?[f.url]:[]);
    void ask(history,images);
  };

  // Drops the chosen reply (and anything after it) and asks again.
  const regenerate = (replyId: string) => {
    if (busy) return;
    const idx = turns.findIndex((t) => t.id === replyId);
    if (idx < 0) return;
    const kept = turns.slice(0, idx);
    if (kept[kept.length - 1]?.role !== "user") return;
    const lastUser = kept[kept.length - 1];
    if (turns[idx]?.model === "image" || (turns[idx]?.error && looksLikeImageRequest(lastUser.display ?? ""))) {
      setTurns(kept.slice(0, -1));
      void makeImage(lastUser.display ?? lastUser.content);
      return;
    }
    const images = (lastUser.files ?? []).flatMap((f) => (f.kind === "image" && f.url ? [f.url] : []));
    setTurns(kept);
    void ask(kept, images);
  };

  const newChat = () => {
    setTurns([]);
    setWorkspace([]);
    setUploaded(null);
    setActiveFile(0);
    setDoc(null);
    setDocOpen(false);
    setCodePinned(null);
    setImageView(null);
  };


  const lastAsked = [...turns].reverse().find((t) => t.role === "user");
  const docAsked = looksLikeDocRequest(lastAsked?.display ?? "");
  const askedKind = restrictedTerminalRequest(lastAsked?.display ?? lastAsked?.content ?? "") || docAsked ? null : codeRequestKind(`${lastAsked?.display ?? ""} ${instructions === CODE_BUILDER ? "code bot" : ""}`);
  const codingNow = busy && !imaging && !docAsked && (askedKind !== null || codePinned !== null);
  const showDoc = !!doc && docOpen;
  const studio = workspace.length > 0 || codingNow || codePinned !== null;
  const studioKind = askedKind ?? codePinned ?? (workspace[0]?.lang === "pine" ? "pine" : workspace[0]?.lang === "python" ? "python" : workspace[0]?.lang === "mql5" ? "mql5" : "generic");
  const studioSeed = turns.length;

  const downloadFile = (name: string, code: string) => {
    const url = URL.createObjectURL(new Blob([code], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  const downloadImage = async (url: string, prompt: string) => {
    try {
      const blob=await imageDownloadBlob(url,personal.media_watermark);
      const href=URL.createObjectURL(blob);
      const a=document.createElement("a"); a.href=href;
      const ext=blob.type==="image/jpeg"?"jpg":blob.type==="image/webp"?"webp":"png";
      a.download=`jenvu_${prompt.toLowerCase().replace(/[^a-z0-9]+/g,"_").slice(0,40)||"image"}.${ext}`;
      document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),30000);
    } catch {toast.error("Could not export the image. Please try again.");}
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* ignore */
    }
  };

  const branchReply = async (replyId: string) => {
    if (busy || branching || temporary || !user?.id) return;
    const history = branchedChatHistory(turns, replyId);
    if (!history) return;
    setBranching(true);
    try {
      const id = crypto.randomUUID();
      await save.mutateAsync({ uid: user.id, id, snapshot: fullConversation({turns: history, workspace: [], activeFile: 0, doc: null, docOpen: false, model}) });
      setActiveId(id);
      await navigate({to: "/dashboard/chat", state: prev => ({...prev, dashboardDraft: ""})});
      toast.success("Branched in a new chat");
    } catch {
      toast.error("Could not branch this chat. Please try again.");
    } finally { setBranching(false); }
  };

  const listenReply = (turn: Turn) => {
    if (!("speechSynthesis" in window)) { toast.error("Listening is not supported in this browser."); return; }
    window.speechSynthesis.cancel();
    if (listening === turn.id) { setListening(null); return; }
    const speech = new SpeechSynthesisUtterance(turn.content.replace(/```[\s\S]*?```/g, "Code block omitted.").replace(/[#*_`]/g, ""));
    speech.lang = "en-US";
    speech.onend = () => setListening(null);
    speech.onerror = () => { setListening(null); toast.error("Could not read this response aloud."); };
    setListening(turn.id);
    window.speechSynthesis.speak(speech);
  };

  const replyActions = (turn: Turn) => <div className="revival-reply-actions mt-3 flex items-center gap-1 text-muted-foreground">
    <ReplyBtn label="Good response" active={votes[turn.id] === "up"} onClick={() => vote(turn.id, "up")}><ThumbsUp size={18} fill={votes[turn.id] === "up" ? "currentColor" : "none"}/></ReplyBtn>
    <ReplyBtn label="Bad response" active={votes[turn.id] === "down"} onClick={() => vote(turn.id, "down")}><ThumbsDown size={18} fill={votes[turn.id] === "down" ? "currentColor" : "none"}/></ReplyBtn>
    <ReplyBtn label="Regenerate" disabled={busy} onClick={() => regenerate(turn.id)}><RotateCw size={18}/></ReplyBtn>
    {!temporary && <ReplyBtn label="Share response" onClick={requestShare}><Share2 size={18}/></ReplyBtn>}
    <ReplyBtn label="Copy reply" onClick={() => void copyText(turn.id, turn.content)}>{copied === turn.id ? <Check size={18}/> : <Copy size={18}/>}</ReplyBtn>
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild><button type="button" aria-label="More response options" title="More response options" className="icon-button"><MoreHorizontal size={18}/></button></DropdownMenuTrigger>
      <DropdownMenuContent align="start" className={`revival-account-menu revival-response-menu ${darkMenus ? "dark" : ""}`}>
        <DropdownMenuItem disabled={busy || branching || temporary} onSelect={() => void branchReply(turn.id)}><GitBranch/>Branch in new chat</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void copyText(turn.id, turn.content)}><Copy/>Copy text</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => downloadFile("Jenvu response.md", turn.content)}><Download/>Download</DropdownMenuItem>
        {turn.image && turn.imageFinal && <DropdownMenuItem onSelect={() => downloadImage(turn.image ?? "", turn.content)}><Download/>Download image</DropdownMenuItem>}
        <DropdownMenuItem onSelect={() => listenReply(turn)}><Volume2/>{listening === turn.id ? "Stop listening" : "Listen"}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>;

  const messages = [
    ...(instructions.trim() ? [{ role: "system", content: instructions.trim() }] : []),
    ...turns.filter((t) => !t.error).map((t) => ({ role: t.role, content: t.content })),
    ...(turns.length ? [] : [{ role: "user", content: input.trim() || "Hello!" }]),
  ];
  const sampleCode = `curl ${API_BASE}/chat/completions \\
  -H "Authorization: Bearer $JENVU_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify({ model, max_tokens: maxTokens, messages }, null, 2).replace(/'/g, "'\\''")}'`;

  const settings = (
    <div className="space-y-5">
      <div>
        <label htmlFor="pg-instructions" className="text-[13px] font-medium text-foreground">
          System prompt
        </label>
        <textarea
          id="pg-instructions"
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          rows={4}
          maxLength={8000}
          placeholder="e.g. Answer in short bullet points."
          className="mt-2 w-full resize-none rounded-lg border border-border bg-muted/40 px-3 py-3 text-[14px] leading-relaxed text-foreground outline-none placeholder:text-muted-foreground focus:border-foreground/40 focus:ring-2 focus:ring-ring/15"
        />
      </div>
      <div>
        <div className="text-[13px] font-medium text-foreground">Effort</div>
        <div role="radiogroup" aria-label="Effort" className="mt-2 grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
          {EFFORTS.map((e) => (
            <button
              key={e.id}
              type="button"
              role="radio"
              aria-checked={effort.id === e.id}
              onClick={() => setMaxTokens(e.tokens)}
              className={`rounded-md px-2 py-1.5 text-[13px] transition-colors ${effort.id === e.id ? "bg-background font-medium text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              {e.label}
            </button>
          ))}
        </div>
      </div>
      <div className="border-t border-border pt-4 text-[13px] text-muted-foreground">
        <div className="flex justify-between"><span>Price</span><span className="text-foreground">${PRICE_PER_MILLION} / 1M tokens</span></div>
        {last && (
          <>
            <div className="mt-2 flex justify-between"><span>Last reply</span><span className="tabular-nums text-foreground">{last.tokens?.toLocaleString()} tokens</span></div>
            <div className="mt-2 flex justify-between"><span>Cost</span><span className="tabular-nums text-foreground">${(last.cost ?? 0).toFixed(6)}</span></div>
          </>
        )}
      </div>
    </div>
  );

  if(!initialPrompt&&!starter&&!turns.length&&!busy&&!studio&&!temporary) return <RevivalStudents onStart={(prompt,picked)=>{setStarter({prompt,files:picked});setInput(prompt);}}/>;

  return (
    <section onClickCapture={e=>{const a=(e.target as HTMLElement).closest?.("a[href]");const href=a?.getAttribute("href");if(!href||!/^https?:/i.test(href))return;const url=new URL(href,window.location.href);if(url.origin!==window.location.origin&&personal.browser_permission==="ask"&&!window.confirm(`Open this website?\n${url.hostname}`)){e.preventDefault();e.stopPropagation();}}} className={`chat-shell revival-chat ${turns.length === 0 && !studio ? "empty-chat" : "conversation-chat"} flex min-h-0 w-full flex-col`}>
      <h1 className="sr-only">Chat</h1>

      <div className={studio ? "flex min-h-0 flex-1 gap-6 pt-2" : "contents"}>
      {studio && <div className="hidden min-h-0 min-w-0 flex-1 flex-col lg:flex">
        <ChatCodeStudio
          files={workspace} busy={busy} kind={studioKind} seed={studioSeed}
          active={Math.min(activeFile, Math.max(workspace.length - 1, 0))}
          onActive={(i) => { setActiveFile(i); setPane("code"); }}
          onDownload={(f) => downloadFile(f.name, f.code)}
          onRename={(from, to) => { const problem = renameFile(from, to); if (problem) toast.error(problem); }}
          onRemove={removeFile} onClose={() => setCodePinned(null)}
        />
      </div>}
      <div className={studio ? "flex min-h-0 w-full flex-col lg:w-[480px] lg:shrink-0" : "contents"}>
      {/* Conversation / examples */}
      <div ref={scroller} className={`chat-no-scrollbar mt-1 min-h-0 overflow-y-auto ${turns.length === 0 && !studio ? "flex-1 lg:flex-none" : "flex-1"}`}>
        {site && <ChatSitePanel embedded domain={site.domain} report={site.report} loading={!site.report} onClose={() => setSite(null)} />}
        {showDoc && doc && <ChatDocView watermark={personal.media_watermark} doc={doc} busy={busy} menuTheme={menuTheme} onClose={() => setDocOpen(false)} />}
        {turns.length === 0 ? (
          <div className={`revival-chat-welcome ${temporary ? "temporary" : ""}`}>
            {temporary ? <><MessageCircleDashed size={26}/><h2>Just stopping by?</h2><p>This chat won’t appear in your recent conversations. Normal service process still applies.</p></> : <><h2>Happy holidays, {String(user?.user_metadata?.["full_name"] || user?.email?.split("@")[0] || "there").split(" ")[0]}!</h2><Link className="celebrate-chip" to="/dashboard/images">Celebrate with images</Link></>}
          </div>
        ) : (
          <div className="space-y-9 pb-6 pt-2">
            {turns.map((t) =>
              t.role === "user" ? (
                <div key={t.id} className="revival-message revival-user-message flex flex-col items-end gap-2">
                  {!!t.files?.length && (
                    <div className="flex max-w-[80%] flex-wrap justify-end gap-2">
                      {t.files.map((f, i) =>
                        f.kind === "image" && f.url ? (
                          <img key={i} src={f.url} alt={f.name} className="h-20 w-20 rounded-xl object-cover" />
                        ) : (
                          <span key={i} className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--console-card)] px-3 py-2 text-[13px] text-foreground">
                            <FileText className="h-4 w-4 text-muted-foreground" /> {f.name}
                          </span>
                        ),
                      )}
                    </div>
                  )}
                  {editing?.id===t.id ? <form className="revival-edit-prompt" onSubmit={e=>{e.preventDefault();sendEdit();}}><textarea autoFocus aria-label="Edit prompt" value={editing.text} onChange={e=>setEditing({id:t.id,text:e.target.value})} onKeyDown={e=>{if(e.key==="Escape")setEditing(null);}} rows={3}/><div className="revival-dialog-actions"><button type="button" className="assistant-pill" onClick={()=>setEditing(null)}>Cancel</button><button className="assistant-pill primary" disabled={!editing.text.trim()||editing.text.trim()===(t.display??t.content)||busy}>Update</button></div></form> : (t.display ?? t.content) && (
                    <div className="revival-user-bubble max-w-[80%] whitespace-pre-wrap break-words rounded-2xl bg-[var(--console-card)] px-5 py-3 text-[16px] leading-[1.65] text-foreground">
                      {t.display ?? t.content}
                    </div>
                  )}
                  <div className="revival-user-actions"><button type="button" className="icon-button" aria-label="Copy prompt" onClick={()=>void copyText(t.id,t.display??t.content)}><Copy size={16}/></button><button type="button" className="icon-button" aria-label="Edit prompt" disabled={busy} onClick={()=>setEditing({id:t.id,text:t.display??t.content})}><SquarePen size={16}/></button></div>
                </div>
              ) : (
                <div key={t.id} className="revival-message revival-assistant-message min-w-0">
                  {t.error ? (
                    <div className="rounded-xl bg-red-500/5 px-4 py-3 text-[14px] text-red-600 dark:text-red-400">
                      {t.content}
                      <button type="button" onClick={() => regenerate(t.id)} disabled={busy} className="ml-2 font-medium text-foreground underline-offset-2 hover:underline disabled:opacity-50">
                        Try again
                      </button>
                    </div>
                  ) : (
                    t.model === "image" ? (
                      <div>
                        {t.image ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setExpandedImage({ turnId: t.id, prompt: t.display ?? t.content, url: t.image, final: !!t.imageFinal })}
                              className="block max-w-full overflow-hidden rounded-2xl"
                              aria-label="Open image"
                            >
                              <span className="generated-image-view"><img src={t.image} alt="AI image" width={512} height={512} className={`max-h-[520px] h-auto w-auto max-w-full object-contain transition-[filter] duration-500 ${t.imageFinal ? "blur-0" : "blur-2xl"}`} />{personal.media_watermark&&t.imageFinal&&<span className="jenvu-media-watermark"><JenvuMark/>Jenvu</span>}</span>
                            </button>
                            {t.imageFinal && <button type="button" onClick={() => void downloadImage(t.image ?? "", t.display ?? t.content)} className="ring-btn mt-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium"><Download className="h-3.5 w-3.5" /> Download image</button>}
                          </>
                        ) : busy && imaging ? (
                          <div className="text-[16px]"><Shimmer>Creating your image…</Shimmer></div>
                        ) : (
                          <p className="text-[14px] text-muted-foreground">This older image has no saved copy. Use Regenerate to create a new image.</p>
                        )}
                        {replyActions(t)}
                      </div>
                    ) : (
                    <>
                      <div className={`text-[16px] leading-[1.7] text-foreground [&_li]:my-1 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 ${studio ? "lg:hidden" : ""}`}>
                        <RevivalReply content={unwrapDocument(stripChoices(t.content))} askBeforeOpening={personal.browser_permission==="ask"} dark={darkMenus}/>
                      </div>
                      {studio && (
                        <div className="hidden text-[16px] leading-[1.7] text-foreground lg:block [&_li]:my-1 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6">
                          <RevivalReply content={stripCode(stripChoices(t.content))} askBeforeOpening={personal.browser_permission==="ask"} dark={darkMenus}/>
                        </div>
                      )}
                      {(() => {
                        const replyFiles = extractReplyFiles(t.content);
                        const replyDoc = extractReplyDocument(t.content);
                        if (!replyFiles.length && !replyDoc) return null;
                        return (
                          <div className="mt-3 flex flex-wrap gap-2.5">
                            {replyDoc && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!exportDocumentPdf(replyDoc,personal.media_watermark)) toast.error("Allow pop-ups for this site to save the PDF.");
                                  }}
                                  className="ring-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium"
                                >
                                  <Download className="h-3.5 w-3.5" /> Download PDF
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDoc(replyDoc);
                                    setDocOpen(true);
                                  }}
                                  className="hidden items-center gap-1.5 rounded-full bg-[var(--console-card)] px-3.5 py-1.5 text-[13px] font-medium text-foreground lg:inline-flex"
                                >
                                  <FileText className="h-3.5 w-3.5" /> Open document
                                </button>
                              </>
                            )}
                            {replyFiles.map((f) => (
                              <button
                                key={f.name}
                                type="button"
                                onClick={() => downloadFile(f.name, f.code)}
                                className="ring-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium"
                              >
                                <Download className="h-3.5 w-3.5" /> Download {f.name}
                              </button>
                            ))}
                          </div>
                        );
                      })()}
                      {(() => {
                        const precedingPrompt = turns.slice(0, turns.indexOf(t)).filter(turn => turn.role === "user").at(-1)?.content ?? "";
                        if (!wantsChatChoices(precedingPrompt)) return null;
                        const choices = extractChoices(t.content);
                        if (!choices.length || t.id !== turns[turns.length - 1]?.id || busy) return null;
                        return (
                          <div className="mt-4 flex flex-col gap-2">
                            {choices.map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => {
                                  setInput("");
                                  void submit(c);
                                }}
                                className="w-fit max-w-full rounded-2xl border border-dashed border-foreground/30 px-4 py-2 text-left text-[14px] text-foreground hover:border-foreground/60 hover:bg-[var(--console-card)]"
                              >
                                {c}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                setInput("");
                                box.current?.focus();
                              }}
                              className="w-fit rounded-2xl px-4 py-2 text-left text-[14px] text-muted-foreground hover:text-foreground"
                            >
                              Something else? Type your own answer below…
                            </button>
                          </div>
                        );
                      })()}
                      {t.truncated && <div role="status" className="mt-3 rounded-2xl border border-border p-3 text-sm text-muted-foreground">This reply reached its length limit. Your text is preserved; continuation uses your API credit.<button type="button" className="assistant-pill ml-2" disabled={busy || t.id!==turns[turns.length-1]?.id} onClick={() => void submit("Continue your previous reply from exactly where it stopped. Do not repeat it; finish the remaining answer.")}>Continue reply</button></div>}
                      {replyActions(t)}
                    </>
                    )
                  )}
                </div>
              ),
            )}
            {busy && !imaging && <RevivalThinking/>}
          </div>
        )}
        {awayFromBottom && turns.length > 0 && (
          <div className="pointer-events-none sticky bottom-3 z-10 mx-auto flex w-full max-w-[760px] justify-center">
            <button
              type="button"
              aria-label="Scroll to latest message"
              onClick={() => scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" })}
              className="pointer-events-auto grid h-9 w-9 place-items-center rounded-full border border-border bg-background text-foreground shadow-md hover:bg-muted"
            >
              <ChevronDown className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      <div className="revival-conversation-composer w-full">
      {taskMode&&personal.task_enabled&&<p className="task-mode-hint">Task mode · Research, plans and finished drafts</p>}


        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          className={`chat-composer ${files.length ? "has-attachments" : ""} ${imageTool ? "image-tool-active" : ""} ${!imageTool && isCompactComposer(input, files.length) ? "composer-compact" : ""}`}
        >
          {!!files.length && <AttachmentPreviews items={files.map(f=>({id:f.id,name:f.name,...(f.kind==="image"?{url:f.url}:{})}))} onRemove={id=>setFiles(current=>current.filter(f=>f.id!==id))}/>}
          <textarea
            ref={box}
            value={input}
            onChange={(e) => setInput(limitComposerWords(e.target.value))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void submit();
              }
            }}
            onPaste={(e) => {
              if (!hasClipboardImage(e.clipboardData)) return;
              if (shouldPreventImagePaste(e.clipboardData)) e.preventDefault();
              void clipboardImages(e.clipboardData).then(images => addFiles(images, "image")).catch(() => toast.error("Could not paste that image. Use Copy image in your browser, or upload the file."));
            }}
            rows={1}
            placeholder="Ask Jenvu"
            aria-label="Message"
            className="max-h-40 min-h-[28px] w-full resize-none bg-transparent text-[16px] text-foreground outline-none placeholder:text-muted-foreground"
          />
          <input ref={imageInput} type="file" accept={IMAGE_ACCEPT} hidden onChange={(e) => { void addFiles(e.target.files, "image"); e.target.value = ""; }} />
          <input ref={fileInput} type="file" accept={`${IMAGE_ACCEPT},${DOC_ACCEPT}`} hidden onChange={e=>{void addFiles(e.target.files,"auto");e.target.value="";}} />
          <input ref={docInput} type="file" accept={DOC_ACCEPT} hidden onChange={(e) => { void addFiles(e.target.files, "doc"); e.target.value = ""; }} />
          <div className="composer-bottom-row mt-1.5 flex flex-nowrap items-end justify-between gap-x-2">
            <div className="-ml-2 flex min-w-0 shrink-0 items-center gap-0.5">
              <DropdownMenu modal={false} open={plusOpen} onOpenChange={setPlusOpen}>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" type="button" aria-label="Attach files" className="shrink-0 rounded-full text-foreground hover:bg-background">
                    {reading ? <Loader2 className="h-4 w-4 animate-spin" /> : plusOpen ? <X className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" side={turns.length ? "top" : "bottom"} sideOffset={10} collisionPadding={12} className={`revival-account-menu revival-upload-menu ${menuTheme}`}>
                  <DropdownMenuItem onSelect={()=>pickUpload(`${IMAGE_ACCEPT},${DOC_ACCEPT}`)}><Paperclip/>Upload files</DropdownMenuItem>
                  <DropdownMenuItem disabled title="Drive is not connected"><HardDrive/>Add from Drive</DropdownMenuItem>
                  <DropdownMenuSub><DropdownMenuSubTrigger><MoreHorizontal/>More uploads</DropdownMenuSubTrigger><DropdownMenuSubContent className={`revival-account-menu revival-upload-menu ${menuTheme}`}>
                    <DropdownMenuItem onSelect={()=>pickUpload(IMAGE_ACCEPT)}><ImageIcon/>Photos</DropdownMenuItem>
                    <DropdownMenuItem onSelect={()=>pickUpload(DOC_ACCEPT.replace('.zip,','').replace('.pdf,',''))}><FileText/>Text files</DropdownMenuItem>
                    <DropdownMenuItem onSelect={()=>pickUpload('.zip')}><FileArchive/>ZIP files</DropdownMenuItem>
                  </DropdownMenuSubContent></DropdownMenuSub>
                  <DropdownMenuSeparator/>
                  <DropdownMenuItem disabled title="Use Task mode for web research"><Search/>Search the web</DropdownMenuItem>
                  <DropdownMenuItem onSelect={()=>setImageTool(!imageTool)}><ImageIcon/><span className="menu-grow">Create image</span>{imageTool&&<Check size={16}/>}</DropdownMenuItem>
                  <DropdownMenuItem disabled title="More tools are not connected"><MoreHorizontal/><span className="menu-grow">More tools</span><ChevronRight size={16}/></DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              {imageTool && <RevivalImageOptions value={imageOptions} onChange={setImageOptions} onClose={() => setImageTool(false)} dark={menuTheme.includes("dark")}/>}

            </div>
            <div className="ml-auto flex min-w-0 items-center gap-1">
              <Popover open={modelOpen} onOpenChange={setModelOpen}>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="sm" type="button" aria-label="Choose a model" className="min-w-0 gap-2 rounded-full px-2.5 text-[14px] text-foreground hover:bg-background">
                    {info && <ProviderLogo provider={info.provider} size="sm" bare />}
                    <span className="max-w-[150px] truncate">{info?.name ?? model}</span>
                    <ChevronUp className="h-4 w-4 shrink-0 text-foreground opacity-70" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" side="top" sideOffset={10} collisionPadding={{top:76,bottom:8,left:8,right:8}} className={`revival-model-menu ${menuTheme} max-h-[min(264px,calc(var(--radix-popover-content-available-height)_-_8px))] w-[min(340px,90vw)] overflow-y-auto rounded-xl border-border bg-background p-2 text-foreground shadow-lg`}>
                  {MIXED_CATALOG.map((m) => (
                    <Button
                      variant="ghost"
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setModel(m.id);
                        setSelectedModel(m.id);
                        setModelOpen(false);
                      }}
                      className="h-auto w-full justify-start gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-muted"
                    >
                      <ProviderLogo provider={m.provider} size="sm" bare />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] text-foreground">{m.name}</span>
                        <span className="block text-[12px] text-muted-foreground">
                          {PROVIDERS[m.provider].label} · {formatContext(m.context)}
                        </span>
                      </span>
                      {m.id === model && <Check className="h-4 w-4 shrink-0 text-foreground" />}
                    </Button>
                  ))}
                </PopoverContent>
              </Popover>
              {busy ? (
                <button
                  type="button"
                  onClick={stop}
                  aria-label="Stop reply"
                  title="Stop"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-[var(--chat-send-bg,#fff)] text-[var(--chat-send-fg,#000)] shadow-sm"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                </button>
              ) : !input.trim()&&!files.length ? <VoiceQueryButton language="en-US" onText={text=>setInput(limitComposerWords(text))} disabled={reading}/> : (
                <button
                  type="submit"
                  disabled={(!input.trim() && !files.length) || reading}
                  aria-label="Send"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-[var(--chat-send-bg,#fff)] text-[var(--chat-send-fg,#000)] shadow-sm transition-opacity disabled:opacity-35"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </form>
        {save.isError && <button type="button" onClick={()=>{if(user?.id&&activeId)save.mutate({uid:user.id,id:activeId,snapshot:fullConversation({turns,workspace,activeFile,doc,docOpen,model})});}}>Retry saving chat</button>}
        {!turns.length && !temporary && <div className="chat-task-switch"><button type="button" className={!taskMode?"active":""} onClick={()=>setTaskMode(false)}>Chat</button><button type="button" className={taskMode?"active":""} disabled={!personal.task_enabled} title={personal.task_enabled?"Research, plans and drafts":"Turn on task mode in Task settings"} onClick={()=>setTaskMode(true)}>Task</button></div>}
      </div>
      </div>
      </div>

      <Dialog open={!!expandedImage} onOpenChange={(open) => { if (!open) setExpandedImage(null); }}>
        <DialogContent className="flex max-h-[90vh] max-w-3xl flex-col">
          <DialogTitle>Image preview</DialogTitle>
          {expandedImage && <ChatImagePanel watermark={personal.media_watermark} view={expandedImage} onDownload={(url) => void downloadImage(url, expandedImage.prompt)} />}
        </DialogContent>
      </Dialog>

      {/* View code */}
      <Dialog open={codeOpen} onOpenChange={setCodeOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Use this chat in your code</DialogTitle>
          </DialogHeader>
          <div className="code-box relative max-h-[60vh] overflow-auto rounded-2xl p-4">
            <button
              type="button"
              onClick={() => void copyText("code", sampleCode)}
              aria-label="Copy code"
              className="code-box-copy absolute right-3 top-3 rounded-md p-1.5"
            >
              {copied === "code" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </button>
            <pre className="whitespace-pre-wrap break-words pr-8 font-mono text-[13px] leading-relaxed"><code>{highlight(sampleCode)}</code></pre>
          </div>
          <p className="text-[13px] text-muted-foreground">
            Create a key on{" "}
            <Link to="/dashboard/api" className="text-foreground underline underline-offset-2">API Keys</Link>{" "}
            and set it as <span className="font-mono">JENVU_API_KEY</span>.
          </p>
        </DialogContent>
      </Dialog>
    </section>
  );
}

/** Larger image preview, opened explicitly from an inline chat image. */
function ChatImagePanel({ view, onDownload, watermark }: { view: ImageView; onDownload: (url: string) => void; watermark: boolean }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-6">
        {view.url ? (
          <div className="generated-image-view"><img src={view.url} alt={view.prompt} className={`max-h-full max-w-full rounded-xl object-contain transition-[filter] duration-500 ${view.final ? "blur-0" : "blur-2xl"}`} />{watermark&&view.final&&<span className="jenvu-media-watermark"><JenvuMark/>Jenvu</span>}</div>
        ) : (
          <div className="flex flex-col items-center gap-3 text-[15px]">
            <Loader2 className="h-6 w-6 animate-spin opacity-60" />
            <Shimmer>Creating your image…</Shimmer>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2 border-t border-current/10 px-4 py-2 text-[12px]">
        <span className="min-w-0 flex-1 truncate opacity-70">
          {view.final ? "Done · Download it or ask for another image" : <span className="inline-flex items-center gap-2"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Drawing your image…</span>}
        </span>
        {view.url && view.final && (
          <button type="button" onClick={() => onDownload(view.url ?? "")} className="ring-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium">
            <Download className="h-3.5 w-3.5" /> Download
          </button>
        )}
      </div>
    </div>
  );
}

/** Reply text without its code blocks (the code is shown in the editor). */
function stripCode(text: string): string {
  return text
    .replace(/```document[\s\S]*?(```|$)/gi, "\n_The document is open on the left._\n")
    .replace(/```[\s\S]*?(```|$)/g, "\n_Code is in the editor._\n")
    .trim();
}

/** Shows a ```document block as normal formatted text (phones, no side view). */
function unwrapDocument(text: string): string {
  return text.replace(/```document[^\n]*\n([\s\S]*?)(```|$)/gi, "$1");
}

const EFFORTS = [
  { id: "fast", label: "Fast", tokens: 2400 },
  { id: "hard", label: "Hard", tokens: 4000 },
  { id: "heavy", label: "Heavy", tokens: 8000 },
] as const;

function ReplyBtn({ label, active, disabled, onClick, children }: { label: string; active?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      aria-pressed={active}
      className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[var(--console-card)] hover:text-foreground disabled:opacity-40 ${active ? "bg-[var(--console-card)] text-foreground" : ""}`}
    >
      {children}
    </button>
  );
}
