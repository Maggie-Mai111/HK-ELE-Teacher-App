import assert from "node:assert/strict";
import test from "node:test";
import { BrowserNavigation } from "../src/services/browserNavigation.js";
import { oneEdit } from "../src/services/searchSuggestions.js";

function setup() {
  const states: unknown[] = [null]; let index = 0;
  const history = {
    get state() {return states[index];},
    pushState(value: unknown) {states.splice(++index); states[index] = value;},
    replaceState(value: unknown) {states[index] = value;},
    go(delta: number) {if (index + delta < 0 || index + delta >= states.length) return; index += delta; nav.pop(states[index]);},
  };
  const nav = new BrowserNavigation(history);
  return {nav, history};
}
test("browser Back/Forward preserves in-memory page and word-card identity", () => {
  const {nav, history} = setup(); let current = "home";
  nav.page("home", () => {current = "home";});
  nav.page("text", () => {current = "unchanged passage";});
  nav.page("word:stressed", () => {current = "stressed";});
  history.go(-1); assert.equal(current, "unchanged passage");
  history.go(1); assert.equal(current, "stressed");
});
test("nested sheets close in order before leaving the underlying card", () => {
  const {nav, history} = setup(); const closed: string[] = []; let current = "card";
  nav.page("text", () => {current = "text";});
  nav.page("card", () => {current = "card";});
  nav.openLayer(() => closed.push("guide"));
  nav.openLayer(() => closed.push("image"));
  history.go(-1); assert.deepEqual(closed, ["image"]); assert.equal(current, "card");
  history.go(-1); assert.deepEqual(closed, ["image", "guide"]);
  history.go(-1); assert.equal(current, "text");
});
test("Done then Back skips a closed sheet, Forward returns to the card", () => {
  const {nav, history} = setup(); let current = "text";
  nav.page("home", () => {current = "home";});
  nav.page("text", () => {current = "text";});
  const done = nav.openLayer(() => assert.fail("closed sheet must not reopen")); done();
  nav.page("card", () => {current = "card";});
  history.go(-1); assert.equal(current, "text");
  history.go(-1); assert.equal(current, "home");
  history.go(1); assert.equal(current, "text");
  history.go(1); assert.equal(current, "card");
});
test("browser history contains no passage, query or callback data", () => {
  const {nav, history} = setup();
  nav.page("private passage", () => {});
  assert.deepEqual(Object.keys(history.state as object).sort(), ["hkele", "id"]);
  assert.ok(!JSON.stringify(history.state).includes("private"));
});
test("spelling candidates cover a single edit and reject distant or exact words", () => {
  for (const [a,b] of [["stresssed","stressed"],["stresed","stressed"],["stresxed","stressed"],["stresesd","stressed"]]) assert.ok(oneEdit(a!,b!));
  for (const [a,b] of [["stressed","stressed"],["strsssd","stressed"],["apple","applys"]]) assert.equal(oneEdit(a!,b!),false);
});
