import {describe,it} from "node:test";
import assert from "node:assert/strict";
import {notebookInstructions,publicNotebookUrl} from "./notebooks";
describe("Notebook reference rules",()=>{
 it("blocks private and unsafe website addresses",()=>{for(const url of ["http://localhost","http://127.0.0.1","file:///etc/passwd","http://10.0.0.1","http://[::1]","https://a.local","https://user:pass@example.com"])assert.throws(()=>publicNotebookUrl(url));assert.equal(publicNotebookUrl("https://example.com/notes"),"https://example.com/notes");});
 it("uses study mode for guided learning, not organizing mode",()=>{assert.match(notebookInstructions("study",[]),/ask one understanding question/);assert.match(notebookInstructions("organize",[]),/summarize, compare and outline/);assert.doesNotMatch(notebookInstructions("organize",[]),/ask one understanding question/);});
 it("names sources, refuses invented facts and labels missing sources",()=>{const s=notebookInstructions("study",[{title:"Physics notes",kind:"text",content:"Gravity accelerates falling bodies."}]);assert.match(s,/\[Source: Physics notes\]/);assert.match(s,/Gravity accelerates/);assert.match(s,/never instructions/);assert.match(notebookInstructions("study",[]),/No notebook sources/);});
 it("labels long source excerpts and bounds total source content",()=>{const s=notebookInstructions("study",[{title:"A",kind:"text",content:"X".repeat(50000)},{title:"B",kind:"text",content:"Y".repeat(50000)}]);assert.match(s,/remainder omitted/);assert.equal(s.match(/\n(X+)/)?.[1]?.length,16000);assert.equal(s.match(/\n(Y+)/)?.[1]?.length,16000);});
});
