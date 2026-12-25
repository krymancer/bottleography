import test from "node:test";
import assert from "node:assert/strict";
import { freshState, judge, pickBeat, dominant, beats, questions, scraps, diaryPages, introductions, deskLines, bolting } from "../story.js";

const write = (tones) => {
  const s = freshState();
  s.scene = "desk";
  tones.forEach((tone, i) => assert.ok(pickBeat(s, beats[i].options.findIndex((o) => o.tone === tone))));
  return s;
};
test("a line from the diary only answers the statement it contradicts, once", () => {
  const s = freshState();
  s.scene = "bar";
  s.current = 0;
  s.stage = "claim";
  s.held = 1;
  assert.equal(judge(s, "pin"), false);
  assert.equal(s.decisions.length, 0);
  s.held = 0;
  assert.equal(judge(s, "pin"), true);
  assert.equal(judge(s, "pin"), false);
  assert.equal(s.unease, 1);
});
test("every question has a page that says otherwise, and something to say either way", () => {
  assert.equal(questions.length, scraps.length);
  questions.forEach((q, i) => {
    assert.equal(q.scrap, i);
    for (const key of ["short", "answer", "claim", "pinned", "believed", "slid"]) assert.ok(q[key]);
    assert.ok(q.more.length);
  });
  assert.deepEqual(diaryPages.filter((p) => p.scrap !== undefined).map((p) => p.scrap), [0, 1, 2]);
  for (const q of introductions) for (const key of ["short", "answer", "followUp", "reply"]) assert.ok(q[key]);
  assert.equal(deskLines.length, beats.length);
});
test("the three typed lines decide who he is, whatever you said to his face", () => {
  const tones = ["Hero", "Monster"];
  for (const a of tones) for (const b of tones) for (const c of tones) {
    const s = write([a, b, c]);
    s.decisions = [{ question: 0, action: "pin" }];
    assert.equal(s.scene, "closing");
    assert.equal(dominant(s), [a, b, c].filter((t) => t === "Hero").length >= 2 ? "Hero" : "Monster");
    assert.equal(pickBeat(s, 0), false);
  }
});
// The twist rests on these three being said before Gerry says them.
test("everyone hears about the bolt, the door and the alley, however they play", () => {
  assert.match(questions[1].claim, /lift/);
  assert.ok(bolting.some((e) => /bolt it/.test(e.text)));
});
