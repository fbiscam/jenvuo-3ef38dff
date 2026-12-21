import { strFromU8, unzipSync } from "fflate";
const TEXT_FILE = /\.(txt|md|csv|json|xml|html|css|js|jsx|ts|tsx|py|java|c|cpp|cs|go|rs|rb|php|sql|yaml|yml|log|mq4|mq5|mqh)$/i;
/** Read text only, never execute archive contents or write paths to disk. */
export function readZipText(bytes: Uint8Array): string {
 let total = 0;
 const entries = unzipSync(bytes,{filter:entry=>{
  if(!TEXT_FILE.test(entry.name) || entry.name.split("/").some(p=>p === ".." || p === ".git") || entry.name.startsWith("/"))return false;
  total += entry.originalSize;
  if(total > 15*1024*1024)throw new Error("ZIP text exceeds 15 MB. Please choose a smaller archive.");
  return true;
 }});
 return Object.entries(entries).map(([name,data])=>`[File: ${name}]\n${strFromU8(data)}`).join("\n\n");
}
