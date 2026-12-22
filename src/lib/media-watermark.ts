import { JENVU_MARK_URL } from "@/components/JenvuMark";

/** Only visual documents carry logos; CSV remains machine-readable data. */
export function watermarkedMarkdown(markdown: string, enabled: boolean): string {
  return enabled ? `${markdown}\n\n---\n\n![Jenvu](${JENVU_MARK_URL}) Jenvu\n` : markdown;
}
export function documentWatermarkHtml(enabled: boolean): string {
  return enabled ? `<footer class="jenvu-document-watermark"><img src="${JENVU_MARK_URL}" width="24" height="24" alt="Jenvu"> Jenvu</footer>` : "";
}

/** Brand generated output locally, never mutate uploads or the original image. */
export async function imageDownloadBlob(url: string, enabled: boolean): Promise<Blob> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not download this image.");
  const source = await response.blob();
  if (!enabled) return source;
  const sourceUrl = URL.createObjectURL(source);
  try {
    const image = new Image(); image.src = sourceUrl; await image.decode();
    const mark = new Image(); mark.src = JENVU_MARK_URL; await mark.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not add the watermark.");
    ctx.drawImage(image, 0, 0);
    const unit = Math.max(1, Math.min(canvas.width, canvas.height) / 600);
    const width = 105 * unit, height = 36 * unit, inset = 12 * unit;
    const x = canvas.width - width - inset, y = canvas.height - height - inset;
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.fillRect(x, y, width, height);
    ctx.drawImage(mark, x + 8 * unit, y + 6 * unit, 24 * unit, 24 * unit);
    ctx.fillStyle = "#111"; ctx.font = `${16 * unit}px Arial`;
    ctx.fillText("Jenvu", x + 39 * unit, y + 24 * unit);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Could not export the image.")), "image/png"));
  } finally { URL.revokeObjectURL(sourceUrl); }
}