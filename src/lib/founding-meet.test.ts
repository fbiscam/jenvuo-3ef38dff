import { it } from "node:test";
import assert from "node:assert/strict";
import { MeetWhatsAppInput, manualActivationBlock, meetSubmissionBlock } from "./founding-meet";

const reviewed = { meet_required: true, id_reviewed_at: "2026-12-25", document_status: "pending", status: "approved" };
it("WhatsApp submission follows ID review, not before", () => {
  assert.equal(meetSubmissionBlock(reviewed), null);
  assert.ok(meetSubmissionBlock({ ...reviewed, id_reviewed_at: null }));
  assert.ok(meetSubmissionBlock({ ...reviewed, status: "pending" }));
  assert.ok(meetSubmissionBlock({ ...reviewed, document_status: "rejected" }));
});
it("already verified members are exempt from Meet", () => {
  assert.ok(meetSubmissionBlock({ ...reviewed, meet_required: false, document_status: "verified" }));
});
it("WhatsApp needs an international number and strips formatting", () => {
  assert.equal(MeetWhatsAppInput.parse({ number: "+92 300-1234567" }).number, "+923001234567");
  assert.equal(MeetWhatsAppInput.safeParse({ number: "03001234567" }).success, false);
  assert.equal(MeetWhatsAppInput.safeParse({ number: "+123<script>" }).success, false);
});
it("no manual funding: only a confirmed Meet makes an application active", () => {
  assert.ok(manualActivationBlock("approved", "active"));
  assert.ok(manualActivationBlock("pending", "active"));
  assert.equal(manualActivationBlock("active", "active"), null);
  assert.equal(manualActivationBlock("pending", "approved"), null);
  assert.equal(manualActivationBlock("approved", "graduated"), null);
  assert.equal(manualActivationBlock("approved", undefined), null);
});
