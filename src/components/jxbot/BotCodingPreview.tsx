import { Check, LockKeyhole } from "lucide-react";

// Deliberately non-executable presentation: never embed the private engine here.
const CODE = `// JX Bot · Gold M30
// Illustrative setup — not executable strategy code

MyIP     = "your registered public IP";
InpMagic = 193030;

workspace  : MetaTrader 5
instrument : XAUUSD
interval   : M30
access     : active paid plan
IP slots   : maximum 2 per user

[ account connection ]
[ closed-candle analysis ]
[ session and news checks ]
[ position protection ]

// Internal trading engine is not included.
// Customer release: compiled EX5 only.
// Compile and demo verification pending.`;
export default function BotCodingPreview() {
  return <div className="jx-code-scene mx-auto mt-12 w-full max-w-[980px] overflow-hidden border text-left">
    <div className="flex flex-wrap items-center gap-3 border-b bg-muted px-5 py-4 text-xs"><span className="font-mono">JX Bot · MetaTrader 5</span><span className="ml-auto inline-flex items-center gap-2"><LockKeyhole className="size-3.5"/>Illustrative setup</span></div>
    <div className="grid md:grid-cols-[minmax(0,1fr)_250px]"><pre className="m-0 overflow-x-auto p-5 font-mono text-[11px] leading-7 text-foreground sm:text-[13px]" aria-label="JX Bot illustrative setup"><code>{CODE.split('\n').map((line,i)=><div key={i}><span className="mr-4 inline-block w-5 select-none text-right text-muted-foreground">{i+1}</span><span className={line.startsWith('//')?'text-muted-foreground':''}>{line||' '}</span></div>)}</code></pre><div className="flex flex-col gap-4 border-t p-5 md:border-l md:border-t-0"><p className="text-xs text-muted-foreground">Workspace checklist</p>{['Gold XAUUSD · M30','Maximum 2 registered IPs','MyIP + InpMagic only','No strategy source files'].map(text=><div key={text} className="flex items-center gap-2 border bg-card p-3 text-xs"><Check className="size-4 shrink-0"/>{text}</div>)}<p className="mt-auto text-xs leading-6 text-muted-foreground">This panel is a design illustration. It is not a compiler result or a verified live account.</p></div></div>
  </div>;
}
