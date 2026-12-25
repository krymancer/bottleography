// The room over the bar, three nights ago. Nothing is explained here; the letter and the diary do that.
export const opening = {
  title: "A parcel on the landing.",
  arrive: [
    "You live over the Last Light. The room is Gerry’s, and he won’t take rent for it. You pulled him out of a fire in October, and as far as he’s concerned that’s that.",
    "Tonight there’s a parcel outside your door. No stamp. Nobody knocked. Your name is on it, in ink that’s started to run.",
  ],
  opened: "The knot comes undone on the first tug. Inside, in oilcloth, there’s an old diary that’s been in water, and a letter folded into it.",
  bothRead: "1683. It’s a hoax, or it’s some lonely old man. You copy the three entries you can read into your notebook anyway. Thursday’s only three days off, and it’s only downstairs.",
  go: "(Thursday. Go and meet him.)",
  barTitle: "The Last Light.",
};

// Wharf Street, outside.
export const arrival = {
  lines: [
    "Thursday, and it hasn’t stopped raining. You’ve been twice round the block to clear your head.",
    "You step over the loose flagstone by the door. You’ve lived here seven weeks and you’ve never once tripped on it.",
  ],
  go: "(Push the door.)",
};

// Gerry, before you sit down. What you tell him about the inspector stays told.
export const counter = {
  welcome: [
    { who: "GERRY", text: "There you are. Look at the state of you. Sit, the pot’s on." },
    { text: "Two sugars. You told him once, the night of the fire, and he’s never had to ask again. He wheezes a bit, bending for the milk." },
    { who: "GERRY", text: "Jean’s posted me a toaster. My sister. Two slices. I said, Jean, there’s one of me." },
    { who: "GERRY", text: "Anyway. That fire inspector rang again." },
  ],
  ask: "What did he want?",
  inspector: [
    { who: "GERRY", text: "It’s the storeroom. He says the bolt on the alley side was across. On the outside. So somebody shut it, he says, with me in there." },
    { who: "GERRY", text: "I said who’d do that? Nobody comes down that alley. You did, thank God, but that was after." },
    { who: "GERRY", text: "So he can come and poke about again, or I sign the form that says accident and we’re done. What would you do?" },
  ],
  answers: [
    { id: "signed", text: "Sign it, Gerry. Put it behind you.", reply: [{ who: "GERRY", text: "Yeah. You’re right. I’ll do it tonight." }] },
    { id: "open", text: "Let him come and look.", reply: [{ who: "GERRY", text: "You think? All right. I’ll ring him Monday. If you think." }] },
  ],
  thanks: [
    { who: "GERRY", text: "I keep thinking, if you hadn’t been walking past." },
    { text: "He says it most days. You’ve never told him to stop." },
  ],
  meeting: "I’m meeting someone. He’ll be at the back.",
  sendOff: [
    { who: "GERRY", text: "At this hour?" },
    { text: "He looks over your shoulder, at the back table. He looks for a bit too long." },
    { who: "GERRY", text: "Right you are. Give us a shout if you want a top-up." },
  ],
  sit: "(Take your tea to the back table.)",
};

// Bellwether as he tells it (a), and as she wrote it (b). One for each entry the water left.
export const visions = [
  {
    id: "fire",
    a: "They queued before it was light. Nobody said good morning.",
    b: "I saw him carry the lamp in.",
    after: "You can smell smoke. It’s only the ashtray.",
  },
  {
    id: "lock",
    a: "Mara on the chapel roof, that autumn.",
    b: "Six of them inside. He had the key.",
    after: "You’ve got hold of the edge of the table. You let go of it.",
  },
  {
    id: "river",
    a: "I walked out of there on my own.",
    b: "I was running away from him.",
    after: "You try to write that down. You get as far as ‘red coat’.",
  },
];

// The letter is in his hand, which is to say, yours.
export const letter = [
  "Hello,",
  "I’m told you write up people’s lives and you’re not soft about it. I’d like you to do mine. One chapter, that’s all.",
  "I’m older than I look. You won’t believe how old, so I won’t put it here.",
  "I’m losing things. I don’t mean keys. I lost a whole wife last year. I found her photograph and had to turn it over to see who she was.",
  "The diary isn’t mine, but it’s about me. Read it first. The water’s had most of it.",
  "Thursday, half past ten, the back table at the Last Light. You know the place. When we’re done, go home and write it up the same night, while I still know what I told you.",
  "Put down what you think I am. I’ll believe whatever you write. I won’t have anything else to go on.",
];

// Water took most of the diary. [[...]] marks what it took.
export const diaryPages = [
  { date: "16 October 1683", text: "The man who came in the spring is still in the barn. Mother says [[we need not feed him]] and that nobody asked him to stay. He says good morning to everyone. [[Nobody says it]] back." },
  { scrap: 0, before: "[[I was at the window because of]] the cold.", after: "Then he ran and rang the bell himself. [[Everyone said how lucky that he]]" },
  { scrap: 1, before: "He told them stone would not burn. [[They all thanked him.]]", after: "I got out by the little window. It took my sleeve. [[I could hear Mara]]" },
  { scrap: 2, before: "[[I did not stop until]] the river.", after: "They could find no pulse in him, [[and then he sat up and]] smiled at me." },
  { date: "", text: "I am grown now and [[nobody believes]] any of it. If you find this [[please]] do not let him tell it." },
];

export const introductions = [
  {
    short: "Where did you get the diary?",
    answer: "It turns up. I’ve put it in two rivers. It just gets wet.",
    followUp: "Who wrote it?",
    reply: "Some kid from the village. Nobody asked her to. She had a good memory, I’ll give her that.",
  },
  {
    short: "Your letter says you’re losing things.",
    answer: "What month is it? No, don’t tell me. November. There’s a calendar by the till. See, I’m all right if there’s a calendar.",
    followUp: "And how old are you?",
    reply: "Forty-three. I’ve been forty-three for a while. I found a door key in my coat last week. Nice key. I’ve no idea what it’s for.",
  },
  {
    short: "Why do you want this written down?",
    answer: "So I can read it. One day I’ll have lost the lot, and I’ll pick that up, and that’ll be who I am. So be nice, or don’t. I won’t know the difference.",
    followUp: "Why me?",
    reply: "You’re handy. You only live upstairs.",
  },
  {
    short: "What do I call you?",
    answer: "What does he call you? Him with the teapot.",
    followUp: "That’s not an answer.",
    reply: "No. Got a bad chest, hasn’t he. You can hear it when it rains.",
  },
];

// The street door, between small talk and Bellwether.
export const bolting = [
  { who: "GERRY", text: "That door’s rattling. Shall I bolt it, or are you still waiting on your fella?", shot: "counter" },
  { who: "THE STRANGER", text: "Have him bolt it." },
  { kind: "you", text: "He’s here, Gerry. Go on, bolt it." },
  { text: "Gerry looks at you, and at the table. Then he comes round the bar and bolts the door.", shot: "keeper", sound: "bolt" },
  { who: "GERRY", text: "There. Nobody’ll bother you.", shot: "keeper" },
  { text: "You open the diary between you and turn it to October." },
  { who: "THE STRANGER", text: "Bellwether. God. Go on, then, what’s she say I did?" },
];

export const scraps = [
  {
    title: "THE FIRE",
    date: "17 OCTOBER 1683",
    text: "I saw him carry the lamp into the grain house. By morning there was no Bellwether.",
  },
  {
    title: "THE LOCK",
    date: "18 OCTOBER 1683",
    text: "Mara gave him the chapel key to mind. There were six of them inside when he turned it.",
  },
  {
    title: "THE RIVER",
    date: "19 OCTOBER 1683",
    text: "I was running away from him when I fell in. He carried me out, and the ferryman told me to say thank you.",
  },
];
export const questions = [
  {
    short: "Where were you when the village burned?",
    topic: "THE FIRE",
    scrap: 0,
    answer: "There’d been no summer. They used to queue at the grain house in the dark, all the way down the lane, and count who was in front. I’d been there since the spring. I’d mended half their roofs. I couldn’t tell you one of them ever asked me in.",
    claim: "I was asleep in the barn. I smelled the smoke and I ran and rang the bell. If I hadn’t, they’d have burned in their beds.",
    pinned: "Did she? She must have been up late.",
    more: [
      "It was only meant to be the grain house. It was a dry night. You don’t think about wind.",
      "They all came out. In their nightshirts, in the snow. And they were so pleased to see me. Somebody’s mother held my face.",
    ],
    believed: "They were good to me after that. Somebody gave me a coat.",
    slid: "It was a dry night. I do remember that. You don’t get many.",
  },
  {
    short: "Who was Mara?",
    topic: "THE LOCK",
    scrap: 1,
    answer: "Chipped tooth. Swore like a docker. She did the chapel roof herself because the men got dizzy. I held the ladder for her once, and she dropped a slate on my hat. She said I watched people like I was waiting for them to fall off something.",
    claim: "When the wind got up I put them in the chapel, because it’s stone. Then the door stuck. The wood swells, and you have to lift those old bolts a bit before they’ll slide. By the time I got it open, there wasn’t any hurry.",
    pinned: "Oh. She gave it to me. That’s right.",
    more: [
      "I was going to open it. I was always going to open it. I just wanted to give it a minute.",
      "They shout for anybody, to start with. Then they remember who’s out there, and it’s your name. All six of them. Nobody’d used it since I got there.",
      "I waited a bit too long, that’s all.",
    ],
    believed: "She’d have liked you. No, she wouldn’t. She didn’t like anybody.",
    slid: "Swollen wood. It’s a bugger. Ask your friend.",
  },
  {
    short: "What happened at the river?",
    topic: "THE RIVER",
    scrap: 2,
    answer: "It was cold. I can’t have been in long, but it was the sort of cold that makes your teeth hurt. The ferryman gave me his blanket. He went on and on about it. I had soup.",
    claim: "I was on my own by then. There wasn’t anyone left to be with.",
    pinned: "Red coat. One sleeve. She bit me, you know, all the way across.",
    more: [
      "She wouldn’t say it. The ferryman had her by the shoulders. Say thank you to the man. And she just looked at me.",
      "She did in the end.",
    ],
    believed: "Good. Put that.",
    slid: "It was good soup.",
  },
];
export const goodbye = [
  { who: "THE STRANGER", text: "That’s all of it. Go up and write it while it’s fresh. Bring it down when you’re done, I’d like to see how I come out." },
  { who: "GERRY", text: "Off up? I’ll keep the pot warm.", shot: "keeper" },
];

// Three sentences decide which man reaches the page: the one you sat with, or the one in the diary.
export const deskLines = [
  [
    { text: "The radiator clicks three times and starts to warm. The desk was Gerry’s brother’s. Gerry carried it up here himself, with his hip.", shot: "desk" },
    { text: "There are four shelves of old notebooks over it. They came with the room, you think. You keep meaning to have a look.", shot: "shelf" },
    { text: "He said he’d believe whatever you put. You wind a sheet in and start with the fire.", shot: "desk" },
  ],
  [{ text: "Down in the bar you can hear Gerry putting the chairs up. Next, the chapel." }],
  [{ text: "Last one. The river, and the girl." }],
];
export const beats = [
  {
    title: "The fire.",
    options: [
      { tone: "Hero", text: "The night Bellwether burned, he was the one who rang the bell." },
      { tone: "Monster", text: "He set fire to Bellwether, and then he ran and rang the bell." },
    ],
  },
  {
    title: "The chapel.",
    options: [
      { tone: "Monster", text: "He had the key in his hand, and he stood there and listened to them call his name." },
      { tone: "Hero", text: "He pulled at the chapel door until his hands gave out." },
    ],
  },
  {
    title: "The river.",
    options: [
      { tone: "Hero", text: "He went into a freezing river and carried a child out alive." },
      { tone: "Monster", text: "She was running away from him. He carried her out and waited to be thanked." },
    ],
  },
];
export const endings = {
  Hero: {
    label: "A GOOD MAN",
    title: "He said thank you.",
    next: "You wrote what he told you. You could write what she saw.",
  },
  Monster: {
    label: "A PSYCHO",
    title: "Somewhere to get dry.",
    next: "You wrote what she saw. You could write what he told you.",
  },
};
export function freshState() {
  return {
    scene: "study",
    introductionsAsked: [],
    asked: [],
    decisions: [],
    current: null,
    held: null,
    stage: "idle",
    picks: [],
    unease: 0,
    deeds: [],
    form: null,
  };
}
// The three typed lines decide it. What you said to his face doesn't.
export function dominant(state) {
  return state.picks.filter((p) => p.tone === "Hero").length * 2 > state.picks.length ? "Hero" : "Monster";
}
export function judge(state, action) {
  if (state.scene !== "bar" || state.stage !== "claim" || state.current === null) return false;
  if (!["pin", "believe", "slide"].includes(action)) return false;
  if (action === "pin" && state.held !== questions[state.current].scrap) return false;
  state.decisions.push({ question: state.current, action });
  if (action === "pin") state.unease++;
  state.stage = "reaction";
  state.held = null;
  return true;
}
// What you told Gerry about the inspector. It comes back at closing time.
export function advise(state, answer) {
  if (state.form || !counter.answers.some((a) => a.id === answer)) return false;
  state.form = answer;
  return true;
}
// Things you do instead of asking. Each happens once.
export function doDeed(state, id) {
  if (state.scene !== "bar" || state.deeds.includes(id)) return false;
  state.deeds.push(id);
  return true;
}
// You go up once he has told you all of it.
export function goUp(state) {
  if (state.scene !== "bar" || state.asked.length < questions.length) return false;
  state.scene = "desk";
  state.stage = "idle";
  state.current = null;
  return true;
}
export function pickBeat(state, index) {
  if (state.scene !== "desk") return false;
  const option = beats[state.picks.length]?.options[index];
  if (!option) return false;
  state.picks.push({ ...option });
  if (state.picks.length === beats.length) state.scene = "closing";
  return true;
}
