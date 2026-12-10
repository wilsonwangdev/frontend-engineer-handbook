import assert from "node:assert/strict";
import test from "node:test";
import { title } from "../src/title.ts";

test("首页标题有内容", () => {
  assert.ok(title.trim());
});
