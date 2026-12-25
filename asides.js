// What happens around the dialogue: what he lets slip, what you notice and explain away,
// and the last hour of the night. Keyed by the moment they follow.
// kind "thought" is your own head; "narr" is what the room shows.
// fx: a cue for the 3D room (glitch, heartbeat, vanish). sound: a noise. shot: where the camera goes.
const thought = (text, extra) => ({ kind: "thought", text, ...extra });
const narr = (text, extra) => ({ kind: "narr", text, ...extra });
const gerry = (text, extra) => ({ who: "GERRY", text, ...extra });
const you = (text, extra) => ({ kind: "you", text, ...extra });

export const asides = {
  "opening-0": [thought("There’s a tin of ginger biscuits on the stairs as well. That one’s from Gerry.")],
  letter: [thought("‘You know the place.’ Everyone knows the place. It’s on the corner.")],
  diary: [thought("It’s a child’s writing at the front. By the last page it’s a grown woman’s.")],
  sitting: [
    narr("He’s there already. You didn’t see him come in. Hat down, collar up, a cigarette going."),
    { who: "THE STRANGER", text: "You brought your tea. Good. Two sugars?" },
    narr("You look at the cup. You sit down."),
    { who: "THE STRANGER", text: "Ask me anything. I might even know." },
  ],
  "intro-2-reply": [thought("You don’t remember telling him that.")],
  "intro-3-reply": [narr("You listen for it. Gerry hasn’t coughed since you sat down.")],
  "q-0-believed": [narr("He looks pleased. He looks round for somewhere to put his ash.")],
  "q-0-pinned": [thought("Gerry’s sister cried when she met you. She held your face, too.", { fx: "heartbeat" })],
  "q-1-pinned": [
    { who: "THE STRANGER", text: "How’s his thumb? He grabbed the handle, didn’t he. It’d have been red hot." },
    narr("He’s had his back to Gerry the whole time.", { shot: "keeper", fx: "heartbeat" }),
  ],
  "q-2-pinned": [narr("He’s smiling. It’s a nice smile. You’d let him in.")],
  "wrong-page": [narr("He reads it, politely. “That’s a different day.”")],
  "pick-Hero": [thought("It reads well.")],
  "pick-Monster": [thought("You read it back. You leave it.")],
};

// Things you do instead of asking.
export const deeds = {
  pocket: {
    label: "(Check your own coat pockets.)",
    entries: [narr("Gerry’s spare keys. A brass lighter, a heavy one."), thought("You gave up in the summer. It must be Gerry’s.")],
  },
  pulse: {
    label: "(Feel for your own pulse.)",
    entries: [narr("You can’t find it. You never can."), thought("Cold hands.", { fx: "heartbeat" })],
  },
  mirror: {
    label: "(Look at the mirror behind the bar.)",
    entries: [narr("There’s the lamp, and your hat, and the back table.", { fx: "vanish" }), thought("The bottles are in the way. You can’t see him from here.")],
  },
  gerry: {
    label: "(Look over at Gerry.)",
    entries: [narr("He’s drying glasses. There’s a pink scar across his thumb, from the door handle in October. He sees you looking and holds up the teapot.")],
  },
};

// Twenty to two. You bring the page down.
export const closing = {
  arrive: [
    narr("The lamp over the back table is still moving. His chair’s been pushed in."),
    narr("One glass, full. The diary. Your lighter, next to the ashtray, on his side."),
  ],
  choices: {
    mirror: { label: "(Sit down and wait. Look in the mirror.)", entries: [narr("There’s you, and there’s his chair.", { shot: "mirror", fx: "glitch" })] },
    ask: "Gerry, where did he go?",
  },
  talk: [
    gerry("Where did who go?"),
    you("The man in the hat. He was sat there two hours."),
    gerry("Nobody’s been in. You had me bolt the door, remember?"),
    gerry("I thought you were reading it out. You know, to hear how it sounded. I didn’t like to interrupt."),
    you("He left his cigarette."),
    gerry("That’s yours. That’s your green packet. I’m forever picking them up off the stairs."),
    narr("You put your page down on the bar, and the diary next to it. It falls open at October. Gerry goes to fill your cup, and then he doesn’t.", { shot: "counter" }),
    gerry("‘I saw him carry the lamp into the grain house.’"),
    gerry("What’s this?"),
    you("It’s just an old diary. Somebody left it outside my door on Monday."),
    gerry("I heard you, Monday. Four in the morning. Out on the landing in the dark. I thought you’d been sick."),
    narr("He puts the teapot down. He’s rubbing his thumb."),
    gerry("That bolt sticks. In the alley. If it’s been raining, you’ve got to lift it a bit or it won’t slide."),
    gerry("You got it first go. You couldn’t see your hand in front of your face, and I heard you do it. Up, and across."),
    gerry("You’d never been down there before."),
  ],
};

// You wrote him kindly, so that's who you are. Nobody dies of it.
export const good = {
  plead: ["I got you out of there, Gerry. Why would I hurt you?", "You’re tired. You’re getting mixed up."],
  leaving: {
    signed: gerry("You told me to sign it. I signed it."),
    open: gerry("You told me to get him back in. I thought, well, that settles it, then. I really did."),
  },
  coat: [
    gerry("I don’t know. I don’t know why you would."),
    gerry("I’m going to go to Jean’s for a bit. You keep the room. You’re all right, you keep it."),
    you("It’s pouring down."),
    gerry("I’ll just get my coat. It’s only in the storeroom."),
    narr("He goes through the back. You hear the light switch. You pick your lighter up off the table.", { shot: "empty", sound: "lighter" }),
    thought("You ought to make sure he gets out all right."),
  ],
  go: "(Go round to the alley.)",
  alley: [
    narr("The bolt’s across. You must have done that on your way past.", { sound: "knock" }),
    gerry("Hello? It’s shut. There’s smoke in here. Is somebody there?"),
  ],
  lift: "(Lift the bolt.)",
  wait: "(Give it a minute.)",
  notYet: [narr("You’ve got your hand on it. It’s warm."), thought("In a minute.")],
  waited: [gerry("Please. I won’t say anything. I’ll tell him it was me, I’ll say I left the heater on. Please.")],
  remembered: [narr("He’s stopped banging. He’s just saying your name now."), thought("There.", { fx: "heartbeat" })],
  open: [narr("Up a bit, and across. First go.", { shot: "bolt" })],
  street: [
    you("I’ve got you. You’re all right, Gerry, I’ve got you."),
    narr("You sit him on the kerb and put your coat round him. It’s a while before he can talk. He’s looking at your hand. You’re still holding the lighter."),
    narr("There are people coming out of the houses. Somebody’s saying you want a medal."),
    gerry("Thank you."),
  ],
  after: [
    narr("They saved the upstairs. Gerry told the inspector he’d left the heater on."),
    narr("He still brings your tea up. Two sugars. He leaves it outside the door now. If you open it while he’s there, he says thank you, and he waits until you say he can go."),
    narr("You finally take down one of the notebooks. 1741. It’s your handwriting. There’s a fire on the first page, and on the last page somebody’s thanking you."),
    narr("You take down the next one."),
  ],
};

// You wrote what she saw. He gets to know, and you don't get to keep it.
export const psycho = {
  give: "(Give him the page, and his keys.)",
  read: [
    narr("You push the page across to him and put his spare keys on top. It’s three lines. It takes him a long time."),
    gerry("You wrote this."),
    you("Just now."),
    gerry("I carried that desk up."),
    gerry("I told Jean you were the best thing that’s happened to me since our Paul died."),
  ],
  form: {
    signed: [you("Don’t send that form."), gerry("No.")],
    open: [you("Ring the inspector. Show him that."), gerry("Yeah.")],
  },
  why: [
    gerry("Were you going to let me out?"),
    narr("You think about it. He watches you think about it."),
    you("I don’t know."),
    gerry("Go on. Go, before I ring them."),
  ],
  leave: "(Unbolt the door. Go.)",
  out: [narr("It slides first go. You don’t look round. You hear him bolt it again behind you, and then the chain.", { sound: "bolt" })],
  upstairs: [
    narr("Your lamp’s still on, so he goes up. He takes down a notebook, and then another one. Four shelves, all in your writing. The first one says 1683."),
    narr("There’s a fire at the front of every one, and somebody saying thank you at the back. He looks for his own name. You hadn’t got to him yet."),
  ],
  street: [
    narr("Behind you the sign goes off. It was a bar you were in. You had it a minute ago, the name of it.", { fx: "glitch" }),
    narr("There’s a lighter in your pocket. A nice one."),
    { who: "A WOMAN", text: "Are you all right, love? You’re wet through." },
    narr("She’s come out to call her cat in. She’s got a kind face. She’s on her own."),
    { who: "A WOMAN", text: "Have you got somewhere to go?" },
    you("No."),
  ],
};
