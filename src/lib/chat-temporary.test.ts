import { it } from "node:test";
import assert from "node:assert/strict";
import { canPersistConversation, canRestoreConversation } from "./chat-temporary";
it("temporary chat never saves over the ordinary chat",()=>{assert.equal(canPersistConversation(true,true,"account"),false);assert.equal(canPersistConversation(false,true,"account"),true);});
it("temporary and new conversations do not restore old messages",()=>{assert.equal(canRestoreConversation(true,0),false);assert.equal(canRestoreConversation(false,1),false);assert.equal(canRestoreConversation(false,0),true);});

it("closing temporary mode permits the ordinary saved conversation again",()=>{assert.equal(canRestoreConversation(false,0),true);});
