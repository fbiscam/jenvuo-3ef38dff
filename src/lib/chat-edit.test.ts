import { it } from "node:test";
import assert from "node:assert/strict";
import { branchedChatHistory, editedChatHistory } from "./chat-edit";

it("branching keeps the selected reply and earlier history without changing the original", () => {
  const turns = [{id:"u",role:"user"}, {id:"a",role:"assistant"}, {id:"later",role:"user"}];
  assert.deepEqual(branchedChatHistory(turns,"a"), turns.slice(0,2));
  assert.equal(turns.length,3);
  assert.equal(branchedChatHistory(turns,"u"),null);
  assert.equal(branchedChatHistory(turns,"missing"),null);
});

it("editing replaces the prompt and discards its later reply branch", () => {
  const turns = [{id:"first",role:"user",content:"Earlier question"}, {id:"answer",role:"assistant",content:"Earlier reply"}, {id:"edit",role:"user",content:"Original"}, {id:"later",role:"assistant",content:"Old answer"}];
  assert.deepEqual(editedChatHistory(turns,"edit"," Updated "), [...turns.slice(0,2), {id:"edit",role:"user",content:"Updated",display:"Updated"}]);
  assert.equal(turns.length,4);
  assert.equal(turns[2]?.content,"Original");
});
it("an edit retains the prompt's attachment context", () => {
  const files = [{name:"notes.txt",kind:"doc"}];
  const turns = [{id:"edit",role:"user",content:"Read this\n\n[notes.txt]\nStudy notes",display:"Read this",files}];
  const edited = editedChatHistory(turns,"edit","Summarize this");
  assert.equal(edited?.[0]?.content,"Summarize this\n\n[notes.txt]\nStudy notes");
  assert.deepEqual(edited?.[0]?.files,files);
});
it("blank edits and assistant-message edits do not change a conversation", () => {
  const turns = [{id:"u",role:"user",content:"Question"}, {id:"a",role:"assistant",content:"Answer"}];
  assert.equal(editedChatHistory(turns,"u"," "),null);
  assert.equal(editedChatHistory(turns,"a","Changed"),null);
  assert.equal(editedChatHistory(turns,"missing","Changed"),null);
});