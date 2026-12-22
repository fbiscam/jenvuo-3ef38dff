import { useEffect, useState } from "react";
import { FileText, X } from "lucide-react";

type Preview = { id: string; name: string; url?: string };
export function AttachmentPreviews({ items, onRemove }: { items: Preview[]; onRemove: (id: string) => void }) {
  return <div className="composer-attachments" aria-label="Attachments">{items.map(item => <div className={`composer-attachment ${item.url ? "image" : "document"}`} key={item.id}>
    {item.url ? <img src={item.url} alt={item.name} width={72} height={72}/> : <><FileText size={24}/><span title={item.name}>{item.name}</span></>}
    <button type="button" aria-label={`Remove ${item.name}`} onClick={() => onRemove(item.id)}><X size={14}/></button>
  </div>)}</div>;
}

/** Blob previews stay on this device and are released when the files change. */
export function FileAttachmentPreviews({ files, onRemove }: { files: File[]; onRemove: (index: number) => void }) {
  const [items, setItems] = useState<Preview[]>([]);
  useEffect(() => {
    const previews = files.map((file, i) => ({ id: String(i), name: file.name, ...(file.type.startsWith("image/") ? { url: URL.createObjectURL(file) } : {}) }));
    setItems(previews);
    return () => previews.forEach(item => { if (item.url) URL.revokeObjectURL(item.url); });
  }, [files]);
  return <AttachmentPreviews items={items} onRemove={id => onRemove(Number(id))}/>;
}