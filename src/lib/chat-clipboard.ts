/** Read the browser's Copy image payload, not just its file-list variant. No server proxy or storage. */
export async function clipboardImages(data: DataTransfer): Promise<File[]> {
  const files = Array.from(data.files).filter(file => file.type.startsWith("image/"));
  if (files.length) return files;
  const items = Array.from(data.items).filter(item => item.kind === "file" && item.type.startsWith("image/"));
  const images = items.map(item => item.getAsFile()).filter((file): file is File => !!file);
  if (images.length) return images;
  // A web selection with text is a text paste, not a Copy image request.
  if (data.getData("text/plain").trim()) return [];
  const html = data.getData("text/html");
  if (!html) return [];
  const doc = new DOMParser().parseFromString(html, "text/html");
  const src = doc.querySelector("img")?.getAttribute("src");
  if (!src || !/^(https?:\/\/|data:image\/)/i.test(src)) return [];
  // Remote HTML-only copies work only when their source permits browser reads.
  const res = await fetch(src, { credentials: "omit", referrerPolicy: "no-referrer" });
  if (!res.ok) throw new Error("Could not read the copied image. Use Copy image, not Copy image address, or upload it.");
  const blob = await res.blob();
  if (!blob.type.startsWith("image/")) throw new Error("The copied link is not an image. Use Copy image or upload the file.");
  if (blob.size > 20 * 1024 * 1024) throw new Error("The copied image is larger than 20 MB.");
  return [new File([blob], "Pasted image", { type: blob.type })];
}
export function hasClipboardImage(data: DataTransfer): boolean {
  return Array.from(data.files).some(f => f.type.startsWith("image/")) || Array.from(data.items).some(i => i.kind === "file" && i.type.startsWith("image/")) || (!data.getData("text/plain").trim() && /<img\b/i.test(data.getData("text/html")));
}
/** Let the browser insert a caption or mixed web selection at the current caret. */
export function shouldPreventImagePaste(data: DataTransfer): boolean {
  return hasClipboardImage(data) && !data.getData("text/plain").trim();
}
