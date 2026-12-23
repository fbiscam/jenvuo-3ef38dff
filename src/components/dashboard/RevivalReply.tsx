import { Children, isValidElement, useMemo, useState, type ReactNode } from "react";
import type { Components } from "streamdown";
import { MessageResponse } from "@/components/ai-elements/message";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

type MarkdownNode = { type: string; tagName?: string; value?: string; children?: MarkdownNode[] };
const firstNode = (node: MarkdownNode | undefined) => node?.children?.find(n => !(n.type === "text" && !n.value?.trim()));
const textContent = (node: MarkdownNode): string => node.value ?? node.children?.map(textContent).join("") ?? "";
const renderedText = (children: ReactNode): string => Children.toArray(children).map(child => {
  if (typeof child === "string" || typeof child === "number") return String(child);
  return isValidElement<{children?: ReactNode}>(child) ? renderedText(child.props.children) : "";
}).join("");

// The reference's bold-led lists become steps; ordinary lists stay ordinary.
const components: Components = {
  strong: ({ node: _node, children }) => <span>{children}</span>,
  li: ({ node, children, ...props }) => {
    const first = firstNode(node);
    const bold = first?.tagName === "strong" || (first?.tagName === "p" && firstNode(first)?.tagName === "strong");
    return <li {...props} className={bold ? "step" : undefined}>{children}</li>;
  },
  table: ({ node: _node, children, ...props }) => <div className="table-scroll"><table {...props}>{children}</table></div>,
};

/** Reference presentation, retaining the full code/math renderer and saved browser permission. */
export function RevivalReply({ content, askBeforeOpening, dark }: { content: string; askBeforeOpening: boolean; dark: boolean }) {
  const [destination, setDestination] = useState<string | null>(null);
  const renderer = useMemo<Components>(() => ({ ...components,
    a: ({ node, href, children }) => {
      let source: string | null = null;
      try { const url = new URL(href ?? ""); if (/^https?:$/.test(url.protocol)) source = url.hostname.replace(/^www\./, ""); } catch { /* Relative links retain their text. */ }
      const text = (node ? textContent(node) : "") || renderedText(children);
      let label: string | null = null;
      // Markdown hardening may add a trailing slash to href; compare normalized URLs.
      try { if (source && new URL(text).href === new URL(href ?? "").href) label = source; } catch { /* Named links keep their text. */ }
      const className = label ? "source-pill" : undefined;
      if (!href) return <span>{children}</span>;
      if (askBeforeOpening) return <button type="button" className={className ?? "reply-link"} onClick={()=>setDestination(href)}>{label ?? children}</button>;
      return <a href={href} className={className} target="_blank" rel="noopener noreferrer">{label ?? children}</a>;
    },
  }), [askBeforeOpening]);
  return <><div className="revival-markdown"><MessageResponse key={askBeforeOpening ? "ask" : "allow"} components={renderer}>{content}</MessageResponse></div>
    <Dialog open={!!destination} onOpenChange={open=>{if(!open)setDestination(null);}}><DialogContent className={`assistant-dialog ${dark?"dark":""}`}><DialogTitle>Open this website?</DialogTitle><p>You’re leaving Jenvu. Check the address before continuing.</p><p className="reply-destination">{destination}</p><div className="revival-dialog-actions"><button className="assistant-pill" onClick={()=>setDestination(null)}>Cancel</button>{destination&&<a className="assistant-pill primary" href={destination} target="_blank" rel="noopener noreferrer" onClick={()=>setDestination(null)}>Open website</a>}</div></DialogContent></Dialog></>;
}