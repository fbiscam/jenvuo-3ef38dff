import {unzipSync,strFromU8} from "fflate";
export async function readNotebookDocx(file:File){
 if(file.size>15*1024*1024)throw new Error("Document is larger than 15 MB.");
 const files=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>f.name==="word/document.xml"&&f.originalSize<=2*1024*1024});
 const xml=files["word/document.xml"];if(!xml)throw new Error("This DOCX could not be read.");
 const doc=new DOMParser().parseFromString(strFromU8(xml),"application/xml");
 const text=Array.from(doc.getElementsByTagName("w:p")).map(p=>Array.from(p.getElementsByTagName("w:t")).map(t=>t.textContent??"").join("")).join("\n").trim();
 if(!text)throw new Error("No readable text found in this document.");
 if(text.length>60000)throw new Error("Document exceeds 60,000 characters. Split it into smaller sources.");return text;
}
