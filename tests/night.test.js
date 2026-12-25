import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { freshState, doDeed, goUp, advise, counter, questions, bolting, goodbye, deskLines, arrival, letter, opening } from "../story.js";
import { asides, deeds, closing, good, psycho } from "../asides.js";

test("each deed happens once, only at the bar", () => {
  const s = freshState();
  assert.equal(doDeed(s, "gerry"), false);
  s.scene = "bar";
  assert.ok(doDeed(s, "gerry"));
  assert.equal(doDeed(s, "gerry"), false);
});
test("you go up once he has told you all of it", () => {
  const s = freshState();
  s.scene = "bar";
  s.asked = [0, 1];
  assert.equal(goUp(s), false);
  s.asked.push(2);
  assert.ok(goUp(s));
  assert.equal(s.scene, "desk");
  assert.equal(questions.length, 3);
});
test("what you tell Gerry about the inspector sticks, and both endings remember it", () => {
  for (const { id } of counter.answers) {
    const s = freshState();
    assert.equal(advise(s, "shrug"), false);
    assert.ok(advise(s, id));
    assert.equal(advise(s, id), false);
    assert.ok(good.leaving[s.form].text);
    assert.ok(psycho.form[s.form].length);
  }
});
// Every line in the night, wherever it is kept.
const lines = [];
(function walk(x) {
  if (Array.isArray(x)) x.forEach(walk);
  else if (x && typeof x === "object") {
    if (typeof x.text === "string") lines.push(x);
    Object.values(x).forEach(walk);
  }
})([asides, deeds, closing, good, psycho, counter, bolting, goodbye, deskLines]);
test("every line only asks for cues, sounds and shots that exist", () => {
  const audio = readFileSync(new URL("../audio.js", import.meta.url), "utf8");
  // world3d.js needs a browser, so its shots are read rather than imported.
  const world = readFileSync(new URL("../world3d.js", import.meta.url), "utf8").match(/SHOTS = \{([\s\S]*?)\n\};/)[1];
  const shots = [...world.matchAll(/^  "?([\w-]+)"?: \{ room/gm)].map((m) => m[1]);
  assert.ok(lines.length > 80);
  for (const e of lines) {
    assert.ok(e.text.length);
    assert.ok([undefined, "glitch", "heartbeat", "vanish"].includes(e.fx), e.fx);
    if (e.shot) assert.ok(shots.includes(e.shot), e.shot);
    if (e.sound) assert.ok(audio.includes(`"${e.sound}"`) || audio.includes(`${e.sound}:`), e.sound);
  }
});
test("people talk; nobody shouts and nobody narrates with dashes", () => {
  const all = [...lines.map((e) => e.text), ...letter, ...opening.arrive, ...arrival.lines, ...questions.flatMap((q) => [q.answer, q.claim, q.pinned, ...q.more, q.believed, q.slid])];
  for (const t of all) assert.doesNotMatch(t, /[!—]/, t);
});
