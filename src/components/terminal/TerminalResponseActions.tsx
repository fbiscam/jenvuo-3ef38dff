import { useState } from "react";
import { Copy, CornerDownRight, RotateCw, ThumbsDown, ThumbsUp } from "lucide-react";
import { MessageAction, MessageActions } from "@/components/ai-elements/message";
export function TerminalResponseActions({ text, followUps, disabled, onRetry, onAsk }: { text: string; followUps: string[]; disabled: boolean; onRetry: () => void; onAsk: (question: string) => void }) {
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  return <div className="mt-3">
    <MessageActions className="flex-wrap text-gc-ink-muted">
      <span className="mr-auto text-[12px]">AI responses may include mistakes</span>
      <MessageAction label="Good response" aria-pressed={vote === "up"} onClick={() => setVote(vote === "up" ? null : "up")}><ThumbsUp className="h-4 w-4" /></MessageAction>
      <MessageAction label="Bad response" aria-pressed={vote === "down"} onClick={() => setVote(vote === "down" ? null : "down")}><ThumbsDown className="h-4 w-4" /></MessageAction>
      <MessageAction label="Regenerate" disabled={disabled} onClick={onRetry}><RotateCw className="h-4 w-4" /></MessageAction>
      <MessageAction label={copied ? "Copied" : "Copy"} onClick={() => { void navigator.clipboard.writeText(text).then(() => { setCopied(true); setCopyError(false); }).catch(() => setCopyError(true)); }}><Copy className="h-4 w-4" /></MessageAction>
    </MessageActions>
    {copyError && <p role="status" className="text-xs text-gc-ink-muted">Copy unavailable. Select the response text to copy it.</p>}
    {!!followUps.length && <div className="mt-4 flex flex-wrap gap-2">{followUps.map(question => <button key={question} type="button" disabled={disabled} onClick={() => onAsk(question)} className="flex items-center gap-2 rounded-full px-3 py-2 text-left text-[13px] ring-1 ring-gc-line transition hover:bg-gc-surface disabled:opacity-50"><CornerDownRight className="h-4 w-4 shrink-0" />{question}</button>)}</div>}
  </div>;
}
