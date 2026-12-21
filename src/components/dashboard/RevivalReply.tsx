import { Children, useMemo, useState } from "react";
import type { Components } from "streamdown";
import { MessageResponse } from "@/components/ai-elements/message";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

// The reference's bold-led lists become steps; ordinary lists stay ordinary.
const components: Components = {
  li: ({ node, children, ...props }) => {
    const first = node?.children.find(n => !(n.type === "text" && !n.value.trim()));
    const bold = first?.type === "element" && (first.tagName === "strong" ||
      (first.tagName === "p" && first.children.find(n => !(n.type === "text" && !n.value.trim()))?.type === "element" &&
        first.children.some(n => n.type === "element" && n.tagName === "strong" && n === first.children.find(c => !(c.type === "text" && !c.value.trim())))));
    return <li {...props} className={bold ? "step" : undefined}>{children}</li>;
  },
  table: ({ node: _node, children, ...props }) => <div className="table-scroll"><table {...props}>{children}</table></div>,
};

/** Reference presentation, retaining the full code/math renderer and saved browser permission. */
export function RevivalReply({ content, askBeforeOpening, dark }: { content: string; askBeforeOpening: boolean; dark: boolean }) {
  const [destination, setDestination] = useState<string | null>(null);
  const renderer = useMemo<Components>(() => ({ ...components,
    a: ({ node: _node, href, children }) => {
      let source: string | null = null;
      try { const url = new URL(href ?? ""); if (/^https?:$/.test(url.protocol)) source = url.hostname.replace(/^www\./, ""); } catch { /* Relative links retain their text. */ }
      const text = Children.toArray(children).filter(c => typeof c === "string").join("");
      const label = source && text === href ? source : null;
      const className = label ? "source-pill" : undefined;
      if (!href) return <span>{children}</span>;
      if (askBeforeOpening) return <button type="button" className={className ?? "reply-link"} onClick={()=>setDestination(href)}>{label ?? children}</button>;
      return <a href={href} className={className} target="_blank" rel="noopener noreferrer">{label ?? children}</a>;
    },
  }), [askBeforeOpening]);
  return <><div className="revival-markdown"><MessageResponse components={renderer}>{content}</MessageResponse></div>
    <Dialog open={!!destination} onOpenChange={open=>{if(!open)setDestination(null);}}><DialogContent className={`assistant-dialog ${dark?"dark":""}`}><DialogTitle>Open this website?</DialogTitle><p>You’re leaving Jenvu. Check the address before continuing.</p><p className="reply-destination">{destination}</p><div className="revival-dialog-actions"><button className="assistant-pill" onClick={()=>setDestination(null)}>Cancel</button>{destination&&<a className="assistant-pill primary" href={destination} target="_blank" rel="noopener noreferrer" onClick={()=>setDestination(null)}>Open website</a>}</div></DialogContent></Dialog></>;
}