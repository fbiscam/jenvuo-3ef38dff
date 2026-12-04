import { test } from "node:test";
import assert from "node:assert/strict";
import { ACCOUNTS_PER_PERSON } from "./account-policy";

test("one person is allowed one Jenvu account", () => {
  assert.equal(ACCOUNTS_PER_PERSON, 1);
});