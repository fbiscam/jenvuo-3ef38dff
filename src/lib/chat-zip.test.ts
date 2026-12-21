import {it} from "node:test";
import assert from "node:assert/strict";
import {strToU8,zipSync} from "fflate";
import {readZipText} from "./chat-zip";
it("ZIP attachments include readable files and ignore binaries",()=>{const text=readZipText(zipSync({"lesson.md":strToU8("Read this lesson"),"photo.png":new Uint8Array([1,2,3])}));assert.equal(text,"[File: lesson.md]\nRead this lesson");});
it("ZIP traversal and repository metadata are not read",()=>{assert.equal(readZipText(zipSync({"../secret.txt":strToU8("secret"),".git/config.txt":strToU8("private"),"notes.txt":strToU8("safe")})),"[File: notes.txt]\nsafe");});
