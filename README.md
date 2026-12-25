# Bottleography — ask him how it started

A short horror story. Someone pays you to write one chapter about his life, so you sit down with him at the back of the bar you live over, with an old diary that says he's lying. Then you go upstairs and decide what he was: a good man, or a psycho. (Spoilers further down.)

[Play in your browser](https://krymancer.github.io/bottleography/).

Plain JavaScript, HTML/CSS and [three.js](https://threejs.org) (r186, vendored in `vendor/`, MIT). There's no bundler, runtime install, analytics or backend, and nothing loads from a third-party host.

**The look.** The street, the study and the bar are modelled and lit in Blender. Each light switch has its own baked lightmap, so the game can dim, flicker or kill one lamp at a time. The table lamp is live and casts real shadows. The people are posed MakeHuman bodies in cloth-simulated coats. Wet cobbles, waxed boards and the glass behind the bar reflect the real scene, except that the glass behind the bar leaves someone out. The picture renders at about 470 lines, passes through smoke, depth of field, bloom and a film grade, and is dithered down to a short palette. The red deepens as he admits things.

**Bellwether.** When he tells you about the fire, the lock or the river, the place fills the screen as he remembers it. Show him the line that says otherwise and the picture burns through to what the diary saw.

**Type and sound.** Prose and titles use [IM Fell English](https://fonts.google.com/specimen/IM+Fell+English), the letter and diary use [Caveat](https://fonts.google.com/specimen/Caveat) and [Cedarville Cursive](https://fonts.google.com/specimen/Cedarville+Cursive), the manuscript uses [Courier Prime](https://fonts.google.com/specimen/Courier+Prime), and labels use [Jersey 10](https://fonts.google.com/specimen/Jersey+10). All are bundled under the SIL OFL. Sound is synthesized in the browser.

## Play locally

Requires Node.js 20+ for the development scripts. No install step.

```sh
npm run dev
```

Open http://localhost:5173. Audio starts on the first click or keypress. Press **Begin** on the title screen. The room fills the window and dialogue runs as subtitles along the bottom, one line at a time. Click anywhere or press Space/Enter to finish a line, then again for the next one. Pick responses with the mouse or the number keys 1–9. Choices in parentheses are things you do; the rest you say aloud. J opens the diary, M opens the manuscript at the desk, and H shows everything said so far. Hover objects in the room to interact: the parcel, the letter, the diary, the typewriter, the bar lamp. Reduced-motion preferences turn off text reveal, camera drift, glitches and flicker.

1. **Monday.** You live rent-free over the Last Light, because you pulled its owner, Gerry, out of a fire. Untie the parcel, read the letter and the diary.
2. **Thursday, the bar.** Talk to Gerry first. What you tell him about the fire inspector comes back later. Then sit down with the stranger and ask him who he is.
3. **Bellwether.** The fire, the chapel, the river, in order. Each time, **Keep listening** to what he claims, then show him the line in the diary that says otherwise (a wrong page costs nothing), believe him, or let it slide.
4. **Small things.** Check your pockets, look over at Gerry, look in the mirror. Each happens once.
5. **The page.** Go up and type three lines. Two or more kind ones make him **A good man**; otherwise he is **A psycho**.
6. **Twenty to two.** Take the page down. What you wrote is what happens next.

Progress is kept in memory only, so refreshing starts a new run.

## Publish with GitHub Pages

GitHub Pages serves the static files directly from the root of `main`. The `.nojekyll` file disables Jekyll processing. All asset imports are relative, so the game works under `/bottleography/` without a separate base-path configuration.

In **Settings → Pages**, the publishing source is **Deploy from a branch**, branch **main**, folder **/ (root)**. Each push to `main` triggers GitHub’s built-in Pages deployment. Run `npm test` before pushing changes. No custom Actions workflow, package installation, or server is required for hosting.

The repository and game are public. GitHub Pages does not provide the password gate described in the itch.io option below. For a restricted friend test, use that itch.io option instead.

## Build and share on itch.io

```sh
npm test
npm run build
```

Upload `release/bottleography-itch.zip`. `dist/` contains the same static web build. Preview the export with `node scripts/serve.mjs --dist` (stop the other server first, or set `PORT=5174`). JavaScript modules require an HTTP server; do not open index.html with a file:// URL.

On itch.io:

1. Create a project and select **HTML Game**.
2. Upload the ZIP and select it as the browser-playable file.
3. Use **Click to launch in fullscreen**, or an embedded viewport at 1920 × 1080 with fullscreen enabled. The game uses a window-filling scene with overlaid dialogue and choices, plus journal pages that open on demand. On small screens the dialogue panel can scroll internally while the scene remains fixed.
4. Set **Visibility & access → Restricted**, then enable **Also allow a password to view page**. Share the page link and password with friends. Restricted projects do not appear in browse/search/profile pages. Download keys are another option.
5. Test the uploaded game in a private browser window before sharing.

A browser link avoids OS-specific executables and installs. The build script only creates local files. It does not create or upload an itch.io project. GitHub Pages publishing is handled separately through pushes to the repository.

Official references: [itch access control](https://itch.io/docs/creators/access-control), [HTML5 upload guide](https://itch.io/docs/creators/html5).

## The story, and where it lives

**Spoilers.** Some people start the fire so that you will thank them for pulling you out. The stranger is you. You burned Bellwether, held the chapel door shut until they were calling your name, and carried out a girl who was running away from you. In October you did it to Gerry. Whatever you type, you become: the good man does it to him again, and gets his thank-you; the other one leaves, forgets, and is asked in out of the rain.

- `story.js`: Gerry at the counter, the letter, the diary, the interview, the typed lines, and the rules. `asides.js`: what he lets slip, the small things you do, the twist (`closing`) and both endings (`good`, `psycho`).
- Only the three typed lines pick the ending (`dominant`). Showing him the diary raises `unease`, which reddens the picture.
- The twist rests on three things every player hears first: old bolts have to be lifted, Gerry bolted the street door, and you had never been in that alley. `tests/story.test.js` guards the first two.
- `art/copy/story-neon.md` is the story pitch this came from. The game departs from it, mostly in the endings.

## How the picture is made

- `world3d.js` holds the three baked rooms, the alley (built in code), the actors and the camera. It takes direction from the story through shots (`SHOTS`), mood (unease) and cues (`glitch`, `heartbeat`, `vanish`, visions). `app.js` cuts to whoever is speaking.
- `baked.js` loads the Blender rooms and patches three's standard material to read up to four lightmaps, and draws the planar reflections.
- `post.js` is everything after the room: air, lens, bloom, film, dither, and the two-layer visions.
- `scenery.js` keeps the pure timing curves for the lamp's voltage dips and the stranger's smoking rhythm.
- `art/blender/` has the scripts that build it all. See [its README](art/blender/README.md). `art/copy/neon.json` is an earlier copy pass, for the story the game had before.

Add `?debug` to the URL to get `window.__world` in the console, for example `__world.shot("mirror", { cut: true })`.

## Friend test

Send the link without explaining the interaction first. Ask afterward:

- Could you tell what you were supposed to do?
- Did pinning feel satisfying or fussy?
- Did the chapter feel like your choice mattered?
- Would you play a second night?

Record completion time, the ending, when they first suspected the twist, and whether they could say in one sentence what it was about. The next content pass should respond to those observations.

## Tailscale playtest

On the Tailscale network, play at [zireael.tailcd7688.ts.net:4173](http://zireael.tailcd7688.ts.net:4173/)
(IP fallback: [100.86.51.62:4173](http://100.86.51.62:4173/)).
The user service `bottleography-preview.service` serves only the `dist/` build
and binds to the machine’s Tailscale IP. Rebuild with `npm run build` to update it.
Use `systemctl --user status bottleography-preview` to inspect it, or
`systemctl --user stop bottleography-preview` to stop it. The host must remain online.
