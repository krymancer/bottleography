import {
  scraps,
  questions,
  beats,
  endings,
  freshState,
  dominant,
  judge,
  pickBeat,
  doDeed as markDeed,
  advise,
  goUp,
  opening,
  arrival,
  counter,
  bolting,
  goodbye,
  visions,
  letter,
  diaryPages,
  deskLines,
  introductions,
} from "./story.js";
import { asides, deeds, closing, good, psycho } from "./asides.js";
import { startWorld } from "./world3d.js";
import { sfx, unlock, ambience, vista } from "./audio.js";

const $ = (id) => document.getElementById(id);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let state = freshState();
let parcelOpened = false;
let read = { letter: false, diary: false };
let onPageClosed = null;
let queue = [];
let after = null;
let typing = null;
let waiting = false;
let generation = 0;
let titleTimer = 0;
let skip = null;

// ——— Subtitles: one line at a time, bottom centre ———
function escape(text) {
  return text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}
const rich = (text) => escape(text).replace(/\*(.+?)\*/g, "<em>$1</em>");
const narr = (text, extra = {}) => ({ kind: "narr", text, ...extra });
const line = (text, who = "THE STRANGER") => ({ who, text });
const title = (text) => ({ kind: "title", text });
const you = (text) => ({ kind: "you", text });
const aside = (id) => asides[id] ?? [];
// A place he remembers fills the screen. turned: the same place, as the diary has it.
const vision = (i, turned = false, hold = 3400) => ({ kind: "vision", i, turned, text: turned === null ? "" : visions[i][turned ? "b" : "a"], hold });
const visionEnd = { kind: "visionEnd" };
const kindOf = (e) => e.kind ?? (e.who ? "line" : "narr");
function whoLabel(e) {
  const kind = kindOf(e);
  if (kind === "you") return "YOU";
  if (kind === "line") return e.who;
  return "";
}
function setSubtitle(e) {
  const sub = $("subtitle");
  const kind = kindOf(e);
  const who = whoLabel(e);
  sub.className = `subtitle ${kind}${e.who === "THE STRANGER" ? " stranger" : ""}`;
  sub.innerHTML = `${who ? `<span class="who">${escape(who)}</span>` : ""}<span class="body"></span>`;
  return sub.querySelector(".body");
}
function finishTyping() {
  if (!typing) return false;
  const t = typing;
  typing = null;
  clearInterval(t.timer);
  t.body.innerHTML = rich(t.text);
  t.done();
  return true;
}
function say(e, done) {
  const body = setSubtitle(e);
  if (reduce) {
    body.innerHTML = rich(e.text);
    return done();
  }
  let n = 0;
  const typed = kindOf(e) === "typed";
  typing = { body, text: e.text, done };
  typing.timer = setInterval(() => {
    n += typed ? 1 : 2;
    body.textContent = e.text.slice(0, n).replace(/\*/g, "");
    if (typed) {
      const ch = e.text[n - 1];
      world.typeKey(ch);
      sfx(ch === " " ? "space" : "key");
    }
    if (n >= e.text.length) finishTyping();
  }, typed ? 70 : 22);
}
function showTitle(text) {
  const card = $("title-card");
  card.textContent = text;
  card.classList.remove("show");
  void card.offsetWidth;
  card.classList.add("show");
  clearTimeout(titleTimer);
  titleTimer = setTimeout(() => card.classList.remove("show"), 3600);
}
function play(entries, choices) {
  generation++;
  skip = null;
  finishTyping();
  queue = entries.filter(Boolean);
  after = choices;
  next();
}
function next() {
  waiting = false;
  $("subtitle").classList.remove("waiting");
  hideChoices();
  const e = queue.shift();
  if (!e) {
    const list = typeof after === "function" ? after() : after;
    if (list) showChoices(list);
    return;
  }
  const g = generation;
  if (e.kind === "vision") {
    $("subtitle").replaceChildren();
    world.vision(visions[e.i].id, e.turned === true);
    sfx(e.turned ? "turn" : "vision");
    vista(visions[e.i].id, e.turned === true);
    if (e.text) {
      showCaption(e.text, e.turned === true, visions[e.i].id);
      record({ kind: "narr", text: e.text });
    }
    // Hold on the picture; a click moves on.
    skip = () => {
      skip = null;
      clearTimeout(timer);
      if (g === generation) next();
    };
    const timer = setTimeout(skip, reduce ? 0 : e.hold);
    return;
  }
  if (e.kind === "visionEnd") {
    endVision();
    return next();
  }
  cue(e);
  record(e);
  if (e.kind === "title") {
    showTitle(e.text);
    return next();
  }
  direct(e);
  say(e, () => {
    if (g !== generation) return;
    // Your own line hands straight back to him, the way a conversation does.
    if (e.kind === "you" && queue.length) return setTimeout(() => g === generation && !typing && next(), 700);
    if (queue.length) {
      waiting = true;
      $("subtitle").classList.add("waiting");
    } else next();
  });
}
function endVision() {
  world.visionEnd();
  vista(null);
  $("caption").className = "caption";
}
function showCaption(text, turned, id) {
  const el = $("caption");
  el.className = `caption ${id}${turned ? " turned" : ""}`;
  el.textContent = text;
  void el.offsetWidth;
  el.classList.add("show");
}
// Who the camera is on: whoever is speaking, cut like a conversation.
function direct(e) {
  if (e.shot) return world.shot(e.shot, { cut: world.shotName !== e.shot });
  const kind = kindOf(e);
  const to = (shot) => world.shot(shot, { cut: world.shotName !== shot });
  if (state.scene === "bar" && state.stage !== "arriving") {
    if (e.who === "THE STRANGER") to("him");
    else if (e.who === "GERRY") to("keeper");
    else if (kind === "thought" || kind === "you") to("you");
    else if (kind === "narr" && world.shotName !== "keeper") to(world.shotName === "him" ? "hands" : "table");
  } else if (state.scene === "closing" && (e.who === "GERRY" || kind === "you")) to("counter");
}
function advance() {
  if (skip) return skip();
  if (finishTyping()) return;
  if (waiting) {
    sfx("tick");
    next();
  }
}
function cue(e) {
  if (e.sound) sfx(e.sound);
  if (!e.fx) return;
  world.cue(e.fx);
  sfx(e.fx === "vanish" ? "glitch" : e.fx);
}
function hideChoices() {
  offered = null;
  $("choices").replaceChildren();
}
let offered = null;
function showChoices(list) {
  offered = list;
  const shownAt = performance.now();
  const items = list.filter(Boolean).map((c, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.className = `choice ${c.cls ?? ""}`;
    b.disabled = !!c.done;
    b.innerHTML = `<span class="num">${i + 1}</span><span class="text">${rich(c.text)}</span>`;
    b.onclick = (event) => {
      event.stopPropagation();
      // Whoever was hurrying through the last line has not read this yet.
      if (b.disabled || performance.now() - shownAt < 250) return;
      sfx("tick");
      if (!c.keep) hideChoices();
      c.fn();
    };
    li.append(b);
    return li;
  });
  $("choices").replaceChildren(...items);
  $("choices").querySelector("button:not(:disabled)")?.focus({ preventScroll: true });
}

// ——— History: everything said tonight ———
function record(e) {
  const p = document.createElement("p");
  const kind = kindOf(e);
  p.className = `entry ${kind}`;
  const who = whoLabel(e);
  p.innerHTML = (who ? `<span class="who">${escape(who)}</span> ` : "") + rich(e.text);
  $("history").append(p);
}
function place(text) {
  const el = $("place");
  el.textContent = text;
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");
}

// ——— Pages: the letter and the diary, in two different hands ———
const damaged = (text) => rich(text).replace(/\[\[(.+?)\]\]/g, '<span class="lost">$1</span>');
function letterPage() {
  $("journal").className = "journal page letter-page";
  $("journal").innerHTML = letter.map((p) => `<p>${escape(p)}</p>`).join("") + '<p class="blot"></p>';
}
function diaryPage() {
  const j = $("journal");
  const presenting = state.scene === "bar" && state.stage === "claim";
  j.className = `journal page diary-page${presenting ? " presenting" : ""}`;
  j.innerHTML = presenting ? '<p class="ask">Which line says otherwise?</p>' : "";
  for (const page of diaryPages) {
    if (page.scrap === undefined) {
      const p = document.createElement("div");
      p.className = "entry";
      p.innerHTML = `${page.date ? `<p class="date">${page.date}</p>` : ""}<p>${damaged(page.text)}</p>`;
      j.append(p);
      continue;
    }
    const scrap = scraps[page.scrap];
    const b = document.createElement("button");
    b.className = "entry scrap";
    b.disabled = !presenting;
    b.innerHTML = `<p class="date">${scrap.date.toLowerCase().replace(/^\w|\s\w/g, (c) => c.toUpperCase())}</p><p>${damaged(page.before)} <span class="key-line">${escape(scrap.text)}</span> ${damaged(page.after)}</p>`;
    b.onclick = () => present(page.scrap);
    j.append(b);
  }
}
function draft() {
  const j = $("journal");
  j.className = "journal manuscript";
  j.innerHTML = '<div class="journal-top"><span>MANUSCRIPT</span><span>CHAPTER 01</span></div><h2>One chapter.</h2><p class="intro">He said he’d believe whatever you put.</p>';
  for (const p of state.picks) j.innerHTML += `<p class="draft-line">${escape(p.text)}</p>`;
  if (state.picks.length < beats.length) j.innerHTML += `<p class="empty-draft">${state.picks.length ? "The rest of the sheet is blank." : "Nothing on it yet."}</p>`;
}
function openJournal(kind = "diary", then = null) {
  if (kind === "manuscript") draft();
  else if (kind === "letter") letterPage();
  else diaryPage();
  // Closing the book without using it puts your choices back.
  const list = offered, g = generation;
  onPageClosed = then ?? (list && (() => g === generation && showChoices(list)));
  hideChoices();
  if (!$("journal-dialog").open) $("journal-dialog").showModal();
  sfx("paper");
}
function closeJournal() {
  if ($("journal-dialog").open) $("journal-dialog").close();
}
function inspectJournal() {
  if (!parcelOpened) return openParcel();
  if (state.scene === "study") return readDiary();
  openJournal();
}

// ——— Three nights ago ———
// Run later, unless the scene has moved on by then.
function later(ms, fn) {
  const g = generation;
  setTimeout(() => g === generation && fn(), reduce ? 0 : ms);
}
function start() {
  state.scene = "study";
  place("OVER THE LAST LIGHT — MONDAY NIGHT");
  world.cut("desk-parcel");
  play([title(opening.title), ...opening.arrive.map((t) => narr(t)), ...aside("opening-0")], [{ text: "(Untie the parcel.)", fn: openParcel }]);
}
function openParcel() {
  if (parcelOpened) return;
  parcelOpened = true;
  generation++;
  finishTyping();
  hideChoices();
  $("subtitle").replaceChildren();
  world.parcel(true);
  sfx("spark");
  later(1500, () => sfx("paper"));
  later(3200, () => sfx("paper"));
  // Let the lid come off and the diary settle before anyone speaks.
  later(5200, () => play([narr(opening.opened)], studyChoices));
}
function studyChoices() {
  return [
    !read.letter && { text: "(Unfold the letter.)", fn: readLetter },
    !read.diary && { text: "(Open the diary.)", fn: readDiary },
    read.letter && read.diary && { text: opening.go, fn: toBar },
  ];
}
function afterReading() {
  return read.letter && read.diary ? [narr(opening.bothRead)] : [];
}
function readLetter() {
  if (!parcelOpened) return openParcel();
  openJournal("letter", () => {
    if (read.letter) return showChoices(studyChoices());
    read.letter = true;
    play([...aside("letter"), ...afterReading()], studyChoices);
  });
}
function readDiary() {
  if (!parcelOpened) return openParcel();
  openJournal("diary", () => {
    if (state.scene !== "study") return;
    if (read.diary) return showChoices(studyChoices());
    read.diary = true;
    play([...aside("diary"), ...afterReading()], studyChoices);
  });
}
function toBar() {
  closeJournal();
  clearStage();
  state.scene = "bar";
  state.stage = "arriving";
  world.cut("door", null, { slow: true, hold: 900 });
  later(3000, () => {
    place("WHARF STREET — THURSDAY, 22:30");
    play(arrival.lines.map((t) => narr(t)), [{ text: arrival.go, fn: enterBar }]);
  });
}
function enterBar() {
  clearStage();
  sfx("door");
  world.cut("bar", () => world.atCounter(), { slow: true, hold: 1200 });
  // On a slow connection the bar may still be on its way. Wait for it in the dark.
  const g = generation;
  world.barReady.then(() => {
    if (g !== generation) return;
    later(1900, () => showTitle(opening.barTitle));
    later(4300, atCounter);
  });
}
// Gerry first. He has kept the pot warm.
const over = (entries) => entries.map((e) => ({ shot: "counter", ...e }));
function atCounter() {
  place("THE LAST LIGHT — THURSDAY, 22:34");
  play(over(counter.welcome), [{ text: counter.ask, fn: askInspector }]);
}
function askInspector() {
  play(over([you(counter.ask), ...counter.inspector]), counter.answers.map((a) => ({ text: a.text, fn: () => tellGerry(a) })));
}
function tellGerry(a) {
  advise(state, a.id);
  play(over([you(a.text), ...a.reply, ...counter.thanks]), [{ text: counter.meeting, fn: mentionHim }]);
}
function mentionHim() {
  play(over([you(counter.meeting), ...counter.sendOff]), [{ text: counter.sit, fn: beginInterview }]);
}
function clearStage() {
  generation++;
  skip = null;
  finishTyping();
  hideChoices();
  $("subtitle").replaceChildren();
}

// ——— The interview ———
function deedChoice(id, back) {
  return { text: deeds[id].label, done: state.deeds.includes(id), fn: () => doDeed(id, back) };
}
function doDeed(id, back) {
  if (!markDeed(state, id)) return;
  const shots = { mirror: ["mirror", "you"], gerry: ["keeper"], pocket: ["you", "you"], pulse: ["hands", "you"] }[id];
  play(deeds[id].entries.map((e, i) => ({ shot: shots[i], ...e })), back);
}
function beginInterview() {
  clearStage();
  sfx("glass");
  world.cut("table", () => world.strangerArrives());
  later(1500, () => {
    state.stage = "idle";
    play(aside("sitting"), introHub);
  });
}
function introHub() {
  world.shot("table", { cut: true });
  return [
    ...introductions.map((q, i) => ({ text: q.short, done: state.introductionsAsked.includes(i), fn: () => askIntroduction(i) })),
    deedChoice("pocket", introHub),
    { text: "Tell me about Bellwether.", fn: beginJournalQuestions },
  ];
}
function askIntroduction(i) {
  const q = introductions[i];
  state.introductionsAsked.push(i);
  state.stage = "introduction-answer";
  play([you(q.short), line(q.answer), ...aside(`intro-${i}-answer`)], [{ text: q.followUp, fn: () => followUp(i) }]);
}
function followUp(i) {
  state.stage = "idle";
  play([you(introductions[i].followUp), line(introductions[i].reply), ...aside(`intro-${i}-reply`)], introHub);
}
function beginJournalQuestions() {
  state.stage = "idle";
  play([you("Tell me about Bellwether."), ...bolting], journalHub);
}
// The diary goes in order, and so do you.
function journalHub() {
  world.shot("table", { cut: true });
  state.stage = "idle";
  state.current = null;
  const n = state.asked.length;
  if (n === questions.length) return [{ text: "(Is that everything?)", fn: farewell }];
  return [
    { text: questions[n].short, fn: () => ask(n) },
    deedChoice("gerry", journalHub),
    n > 0 && deedChoice("mirror", journalHub),
  ];
}
function ask(i) {
  const q = questions[i];
  state.current = i;
  state.asked.push(i);
  state.stage = "answer";
  sfx("glass");
  const choices = () => [{ text: "(Keep listening.)", fn: showClaim }, i === 2 && deedChoice("pulse", choices)];
  play([you(q.short), line(q.answer), ...aside(`q-${i}-answer`)], choices);
}
function showClaim() {
  state.stage = "claim";
  const i = state.current;
  play([vision(i), line(questions[i].claim), visionEnd, ...aside(`q-${i}-claim`)], claimChoices);
}
function claimChoices() {
  return [
    { text: "(Open the diary. Show him the line.)", fn: () => openJournal(), keep: true },
    { text: "I believe you.", fn: () => decide("believe") },
    { text: "(Let it slide.)", fn: () => decide("slide") },
  ];
}
function present(i) {
  // A second press can land on the page while it closes.
  if (state.stage !== "claim") return;
  closeJournal();
  const q = questions[state.current];
  state.held = i;
  const shown = narr(`You turn the diary round and put your finger under the line. “${scraps[i].text}”`);
  if (judge(state, "pin")) {
    sfx("pin");
    world.unease(state.unease);
    const n = state.current;
    play([shown, vision(n, null, 1500), vision(n, true, 5200), line(q.pinned), line(q.more[0]), visionEnd, { kind: "thought", text: visions[n].after, shot: "you" }, ...q.more.slice(1).map((t) => line(t)), ...aside(`q-${n}-pinned`)], journalHub);
  } else {
    state.held = null;
    play([shown, ...aside("wrong-page")], claimChoices);
  }
}
function decide(action) {
  const q = questions[state.current];
  const said = action === "believe" ? you("I believe you.") : null;
  judge(state, action);
  const key = action === "believe" ? "believed" : "slid";
  play([said, line(q[key]), ...aside(`q-${state.current}-${key}`)], journalHub);
}

function farewell() {
  play([you("Is that everything?"), ...goodbye], [{ text: "(Go up and write it.)", fn: goUpstairs }]);
}

// ——— The desk ———
function goUpstairs() {
  if (!goUp(state)) return;
  closeJournal();
  clearStage();
  world.cut(
    "desk",
    () => {
      world.writerAtDesk(true);
      world.carriageReturn();
    },
    { slow: true, hold: 900 },
  );
  later(3300, () => {
    place("OVER THE LAST LIGHT — 01:15");
    renderDesk();
  });
}
function renderDesk() {
  const n = state.picks.length;
  const beat = beats[n];
  play([title(beat.title), ...deskLines[n]], () => beat.options.map((o, i) => ({ text: o.text, fn: () => pick(i) })));
}
function pick(i) {
  if (!pickBeat(state, i)) return;
  const p = state.picks.at(-1);
  play([{ kind: "typed", text: p.text }, ...aside(`pick-${p.tone}`)], () => {
    world.carriageReturn();
    sfx("ding");
    return state.scene === "closing" ? [{ text: "(Take it down to him.)", fn: closingTime }] : renderDesk();
  });
}

// ——— Twenty to two ———
function scene(shot, label, then, next, { hold = 900 } = {}) {
  closeJournal();
  clearStage();
  world.cut(shot, then, { slow: true, hold });
  later(2400 + hold, () => {
    if (label) place(label);
    next();
  });
}
function closingTime() {
  scene("empty", "THE LAST LIGHT — 01:40", () => {
    world.writerAtDesk(false);
    world.reveal();
  }, () => play(closing.arrive, closingChoices));
}
let looked = false;
function closingChoices() {
  const { mirror, ask } = closing.choices;
  return [
    !looked && { text: mirror.label, fn: () => { looked = true; play(mirror.entries, closingChoices); } },
    { text: ask, fn: () => play([you(ask), ...closing.talk], dominant(state) === "Hero" ? goodChoices : psychoChoices) },
  ];
}

// You wrote him kindly.
function goodChoices() {
  return good.plead.map((t) => ({ text: t, fn: () => play([you(t), good.leaving[state.form], ...good.coat], [{ text: good.go, fn: toAlley }]) }));
}
function toAlley() {
  ambience(true, { night: true });
  scene("alley", "THE ALLEY — 01:58", () => {
    world.startFire();
    world.unease(4);
    vista("fire", true);
  }, () => {
    state.scene = "alley";
    play(good.alley, () => boltChoices(0));
  }, { hold: 500 });
}
// The bolt is right there the whole time.
function boltChoices(waits, tried = false) {
  return [
    waits < 2
      ? { text: good.lift, done: tried, fn: () => play(good.notYet, () => boltChoices(waits, true)) }
      : { text: good.lift, fn: liftBolt },
    waits < 2 && { text: good.wait, fn: () => giveItAMinute(waits) },
  ];
}
function giveItAMinute(waits) {
  sfx("knock");
  if (waits === 0) return play(good.waited, () => boltChoices(1));
  play([vision(1, null, 900), vision(1, true, 4200), visionEnd, ...good.remembered], () => {
    // The picture took the sound of the fire with it.
    vista("fire", true);
    return boltChoices(2);
  });
}
function liftBolt() {
  world.liftBolt();
  later(500, () => sfx("bolt"));
  play(good.open, null);
  setTimeout(() => {
    ambience(true, { night: false });
    scene("burning", "WHARF STREET — 02:11", null, () => play(good.street, [{ text: "That’s all right.", fn: threeWeeks }]));
  }, reduce ? 0 : 3000);
}
function threeWeeks() {
  vista(null);
  scene("shelf", "OVER THE LAST LIGHT — THREE WEEKS LATER", () => world.unease(1), () => {
    state.scene = "end";
    play(good.after, endCard);
  });
}

// You wrote what she saw.
function psychoChoices() {
  return [{ text: psycho.give, fn: () => play([...over(psycho.read), ...over(psycho.form[state.form]), ...over(psycho.why)], [{ text: psycho.leave, fn: walkOut }]) }];
}
function walkOut() {
  state.scene = "leaving";
  world.walkOut();
  play(psycho.out, [{ text: "(Walk.)", fn: heGoesUp }]);
}
function heGoesUp() {
  scene("shelf", "OVER THE LAST LIGHT — 02:05", null, () => play(psycho.upstairs, [{ text: "(Keep walking.)", fn: awayDown }]));
}
function awayDown() {
  scene("away", "WHARF STREET — 02:20", () => world.resetNight(), () => {
    state.scene = "end";
    play(psycho.street, endCard);
    setTimeout(() => {
      if (state.scene !== "end") return;
      world.signOff();
      sfx("spark");
    }, reduce ? 0 : 1100);
  });
}

function endCard() {
  const tone = dominant(state), end = endings[tone];
  const el = $("end");
  el.className = `end-card ${tone}`;
  el.innerHTML = `<div class="chip">${end.label}</div><h2>${end.title}</h2><div class="ending-manuscript">${state.picks.map((p) => `<p>${escape(p.text)}</p>`).join("")}</div><p class="next">${end.next}</p>`;
  el.hidden = false;
  $("subtitle").replaceChildren();
  $("title-card").classList.remove("show");
  return [{ text: "Write another version.", fn: restart }];
}
function restart() {
  state = freshState();
  parcelOpened = looked = false;
  read = { letter: false, diary: false };
  $("end").hidden = true;
  $("history").replaceChildren();
  closeJournal();
  world.resetNight();
  world.writerAtDesk(false);
  world.parcel(false);
  world.unease(0);
  vista(null);
  ambience(true, { night: false });
  start();
}

// ——— Wiring ———
const world = startWorld($("world"), {
  reduced: reduce,
  hotspotLabel(name) {
    if (name === "parcel") return parcelOpened ? null : "Untie the parcel";
    if (name === "journal") return parcelOpened && (state.scene === "bar" || state.scene === "study") ? "The diary [J]" : null;
    if (name === "letter") return parcelOpened && state.scene === "study" ? "The letter" : null;
    if (name === "manuscript") return state.scene === "desk" ? "Read your page [M]" : null;
    if (name === "lamp") return state.scene === "bar" || state.scene === "closing" ? "The lamp" : null;
    return null;
  },
  onPick(name) {
    if (name === "parcel") openParcel();
    else if (name === "journal") inspectJournal();
    else if (name === "letter") readLetter();
    else if (name === "manuscript") openJournal("manuscript");
    else if (name === "lamp") sfx("spark");
  },
  onHoverStart(name) {
    if (name === "letter" || name === "journal") sfx("paper");
  },
  onProgress(done) {
    $("front")?.style.setProperty("--done", done);
  },
  onHover(label, x, y) {
    const tip = $("tooltip");
    tip.hidden = !label;
    if (label) {
      tip.textContent = label;
      tip.style.transform = `translate(${x + 14}px, ${y + 14}px)`;
    }
  },
});
if (new URLSearchParams(location.search).has("debug")) window.__world = world;
// Clicking the room or the subtitle moves the scene on, unless it lands on something you can pick up.
for (const el of [$("world"), $("subtitle")])
  el.addEventListener("click", () => {
    if ($("tooltip").hidden) advance();
  });
$("journal-toggle").onclick = inspectJournal;
$("journal-close").onclick = closeJournal;
$("journal-dialog").addEventListener("close", () => {
  const then = onPageClosed;
  onPageClosed = null;
  then?.();
});
$("history-toggle").onclick = () => $("history-dialog").showModal();
$("history-close").onclick = () => $("history-dialog").close();
for (const id of ["journal-dialog", "history-dialog"])
  $(id).addEventListener("click", (event) => {
    if (event.target !== $(id)) return;
    const r = event.target.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) $(id).close();
  });
$("fullscreen-toggle").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $("notice").textContent = "Fullscreen isn’t available in this browser.";
  }
};
document.addEventListener("pointerdown", unlock, { capture: true });
document.addEventListener("keydown", unlock, { capture: true });
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || !opened) return;
  const dialogOpen = $("journal-dialog").open || $("history-dialog").open;
  if ((e.code === "Space" || e.key === "Enter") && !dialogOpen && !e.target.closest("button")) {
    e.preventDefault();
    advance();
    return;
  }
  if (/^[1-9]$/.test(e.key) && !dialogOpen) {
    const b = $("choices").querySelectorAll("button")[Number(e.key) - 1];
    if (b && !b.disabled) {
      e.preventDefault();
      b.click();
    }
    return;
  }
  const key = e.key.toLowerCase();
  if (key === "j" && !$("history-dialog").open) {
    e.preventDefault();
    $("journal-dialog").open ? closeJournal() : inspectJournal();
  } else if (key === "m" && !$("history-dialog").open && state.scene === "desk") {
    e.preventDefault();
    $("journal-dialog").open ? closeJournal() : openJournal("manuscript");
  } else if (key === "h" && !$("journal-dialog").open) {
    e.preventDefault();
    $("history-dialog").open ? $("history-dialog").close() : $("history-dialog").showModal();
  }
});

// ——— The front of the book ———
let opened = false;
function open() {
  if (opened || $("begin").disabled) return;
  opened = true;
  unlock();
  sfx("ding");
  document.body.classList.remove("at-title");
  $("front").classList.add("gone");
  setTimeout(() => $("front").remove(), reduce ? 0 : 1600);
  start();
}
$("begin").onclick = open;
world.ready.then(() => {
  world.fadeIn(1.1);
  $("front").classList.add("ready");
  $("begin").disabled = false;
  $("begin").focus({ preventScroll: true });
}, (error) => {
  console.error(error);
  $("front-status").textContent = "The room would not open. Reload the page, or try a browser with WebGL 2.";
});
