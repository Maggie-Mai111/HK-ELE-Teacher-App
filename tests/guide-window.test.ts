import test from "node:test";
import assert from "node:assert/strict";
import { guideWindowUrl, readGuideLocation } from "../src/services/guideWindow";

test("guide URL shares only the current chapter and step, never original query/hash", () => {
  const url = guideWindowUrl("https://example.org/HK-ELE-Teacher-App/?text=private#word", "check", 3);
  assert.equal(url, "https://example.org/HK-ELE-Teacher-App/?guide=check&step=4");
  assert.deepEqual(readGuideLocation(new URL(url).search, {browse:6,check:6}), {topic:"check",step:3});
});
test("ordinary app entry remains ordinary; malformed guide steps safely open first step", () => {
  assert.equal(readGuideLocation("", {browse:6,check:6}), null);
  for (const value of ["0", "-1", "7", "2.5", "abc", "Infinity"])
    assert.deepEqual(readGuideLocation(`?guide=check&step=${value}`, {browse:6,check:6}), {topic:"check",step:0});
  assert.deepEqual(readGuideLocation("?guide=invalid&step=1", {browse:6,check:6}), {topic:"browse",step:0});
});
