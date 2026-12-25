import { it } from "node:test";
import assert from "node:assert/strict";
import { imageReserveFailure, imageGatewayFailure } from "./image-errors";
it("only actual account reserve shortage shows insufficient credit", () => {
  assert.equal(imageReserveFailure("INSUFFICIENT_IMAGE_RESERVE").status, 402);
  assert.equal(imageReserveFailure("permission denied for function").status, 503);
  assert.notEqual(imageReserveFailure("IMAGE_ALREADY_PENDING").status, 409);
});
it("workspace credit failures do not blame the user's API balance", () => {
  const result = imageGatewayFailure("payment_required", "not_started");
  assert.equal(result.status, 503); assert.equal(result.release, true);
});
it("unknown or executed image failures never release credit or retry", () => {
  assert.equal(imageGatewayFailure("timeout", "unknown").release, false);
  assert.equal(imageGatewayFailure("operation_failed", "failed").release, false);
});
it("only proven unstarted requests can release their hold", () => {
  assert.equal(imageGatewayFailure("request_rejected", "not_started").release, true);
  assert.equal(imageGatewayFailure("rate_limited", "not_started").status, 429);
});
