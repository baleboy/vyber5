# VYBER 5 — Episode 14: "City in Flames! Unleash the Star Blade!"

One playable section of the game: launch sequence → robot duel. About five minutes.

    cd game
    python3 -m http.server
    # open http://localhost:8000 in Chrome (needs WebGL2)

Everything is local; no network is needed once the folder is served.

If another game appears, or the console shows 404s for files that are not in this
folder, Chrome is reusing pages cached from a different project on the same port.
Press Cmd+Shift+R, or use a port of its own: `python3 -m http.server 8056`.

## Controls

| Key | Action |
| --- | --- |
| Arrows / WASD | steer, fly, choose, ignition switches; Up jumps in the scramble (touch: swipe up) |
| Space / Enter | run (mash it), shout, guard, fire, confirm, advance dialogue |
| Tab | skip the current scene |
| V | 4:3 television frame |
| F / M | fullscreen / mute |

A gamepad works too (stick or d-pad, A).

* **Scramble** — one unbroken take from the corridor to the cockpit (`js/scramble.js`). Takeshi dares Nagisa to a race to the split, and she comes sprinting up beside him. Mash SPACE to run faster, press UP when the ring closes to jump for the grips, and he swings into a rocket sled (`js/sled.js`) that waits inside the chute. The chute is a bobsleigh run (`js/slide.js`, `W.buildChute`): the bends throw the sled outwards, and the strip that earlier launches have polished into the lane is the fast way through. Holding it gives speed and LAUNCH SYNC, each bend is judged at its exit, and the bare wall scrapes and slows him. Nagisa races her own sled in the chute beside his, behind an open gallery, until the two part for the Hawk and the Swallow just before the jump. Whoever is ahead there wins. Then the base is hit, and three burst pipes blow steam across the lane to swerve around. The sled stops at the buffers, he does not: UP at the edge, and a well-timed, fast jump goes higher. Takeshi changes into the suit in mid-air, then skydives: arrows steer against the wind, SPACE plus a direction does a trick (barrel roll, dive roll, back flip, or a somersault with no direction), and staying over the Hawk's marker earns a clean landing. Three tricks, at least two of them different, and Nagisa has something to say about it.
* **Docking** — one unbroken take that you fly (`js/dive.js`, then `js/dock.js`): out of the canyon into the lake, along a line of light rings that climbs over the sleeping giant, over the top, and nose first down the blue beams into the open head. The camera then swings round to the cockpit as the seat turns and the eyes light. Each ring adds sync, and so does a clean dive. Off the line, the Hawk breaks away and comes round again with less wind, and the third time the beam pulls it in.
* **Catapult** — the shuttle drags the Hawk down the whole track, out over the ledge, and stops dead against two hydraulic buffers; the jet flies on. The better the thrust, the less it dips after the edge.
* **Ignition** — in the cockpit (`js/ignite.js`, `js/cockpit.js`). Four switches light up in turn: press the arrow shown, or tap the switch. Then hold SPACE and let go while the needle is in the red. The catapult does the rest.
* **Tunnel** — the way out of the base (`js/tunnel.js`). Arrows steer. The security doors of the shaft snap open just ahead of the jet, except the last one, which jams half open: shoot it down with SPACE, or line up with the gap and the Hawk rolls on its side and slips through. A glass tube crosses the lake bed past the sleeping giant, and runs into the mouth of an underwater cave with a river along its floor. The saucers are bombing the mountain and the lake pours in through the cracks: shoot the falling boulders to pieces with SPACE or dodge them, and follow the river out through the waterfall. Each boulder broken or dodged adds a little LAUNCH SYNC and each hit takes some away.
* **Canyon** — saucers to shoot, and three supply capsules that Nagisa throws from the Swallow (`js/supply.js`): a triple vulcan, a barrier that takes two hits, and the Swallow Strike. Fly into them to catch them. The last one comes just ahead of a squadron of sixteen saucers: with it, time slows while Nagisa locks on to all of them, and SPACE lets her missiles go. Without it, Takeshi has to get through them alone.
* **Launch** — grips, slide, jump, tricks, landing, switches, thrust, tunnel, saucers, supplies and docking fill LAUNCH SYNC. It sets your starting Fighting Spirit, and a sync of 80% or more adds 15% attack power.
* **The duel is played, not timed** (`js/duel.js`). Each weapon has its own part to play in the middle of its film:
  * *Spiral Knuckle* — fly the fist down the avenue into the moving mark, dodging the acid. A miss glances off and breaks nothing.
  * *Vyber Thunder* — answer the arrows in order to call the lightning. Red ones mean the opposite way.
  * *Photon Blazer* — hold the ray on the weaving core while it kicks.
  * *Call Nagisa* — sweep the sight over every mark, then SPACE to fire. All of them opens the chest for ×1.5, most of them ×1.3, too few and it keeps its guard.
  * *Call Goro* — lean against the beast to keep the grip in the green. If it tears loose, its next blow is only halved.
* **Defence** — the panel under the beast's name says what is coming, so it can be planned against.
  * *Death Scythe* — a string of blows. A red stroke shows where each will pass and it lands when the stroke is full: duck, jump, or step to the other side. SPACE guards anything for less than half the damage; at the last instant it is a parry. In the true form it feints: the stroke changes. Avoid them all to counter-attack.
  * *Acid Breath* — keep moving along the street between the shells, then jump the jet that sweeps the ground.
  * *Death Claw* (true form) — left, right, left, right to wrench free.
  * *Hell-Core Blaster* (true form) — hold SPACE for each pulse and let go in between, or the barrier burns out.
* **It learns** — use the same weapon twice running and it is harder to land (more acid, reversed arrows, a faster core). Mix them.
* **Shout** — SPACE as the ring closes, for the team attack and the final blow.
* **The finish is yours** (`js/finish.js`, `js/skycatch.js`, `js/vslash.js`): one flight, up through the clouds and back. Nagisa lets the Star Blade go over your head; dive after it and keep the cross of his hand in the brackets on the hilt, and he gains on it. Then straight back down at the beast, which Goro is holding, for the **V-slash**: two strokes, down through the chest and up through the hips. Each time, hold SPACE to charge the blade and let go as the beast strikes: its scythe first, then its tail. Its weapon flashes when it means it; before that is a feint. A bad stroke throws him back for another go; the fourth time he does it by himself, but the rank remembers.
* **Chest armor** — Gildora starts with four plates, shown under its name. They deflect beams. A Spiral Knuckle that lands breaks one, or two while its guard is open. When they are gone the beast shows its true form. The red core behind the armor hates the Photon Blazer. Thunder numbs the beast, so its next blow does half the damage, and shorts out a charging Hell-Core.
* **Weak-point hit** — gives you one more action in the same turn.
* **Call Nagisa** — the Swallow strafes Gildora; it rears up and bares its weak point for your next attack. Does not use the turn.
* **Call Goro** — joins halfway through the fight. The Drill pins the beast and it loses its next move. Does not use the turn.
* **At 0 HP** Vyber 5 falls. Press Space to stand up again with 400 HP. Each fall halves your Fighting Spirit, lets Gildora recover 8% of its HP and lowers your rank, but the beast also gives you a little more time to react.
* **If the fight drags on** — after six turns Nagisa tears off the last armor plates herself; later Morgas makes the beast burn its own life for a final blast. Both lead on to the next part of the story.
* **Team attack** — call both in the same turn. Each call needs a few turns to recharge.
* **Rank** — one third launch sync, two thirds battle: guard timing, shouts, damage taken and falls.

On a phone (hold it sideways): drag on the left half to steer, tap to act, tap a menu row to choose it, tap SKIP to skip a scene.

URL extras: `?auto` lets the game play itself, `?scene=battle` (title, prologue, card, base, chute, ignition, flight, docking, battle, epilogue, results) jumps to a scene.

## Credits

* Engine: three.js r188 (MIT, `vyber5-ep14/lib/three.LICENSE`). Models, toon/gouache shaders, effects, sound effects and score were made for this project.
* Music rendered with the GeneralUser GS soundfont (S. Christian Collins).
* 2D cels (characters, cut-ins, portraits): generated with Google Gemini from the approved design sheets in `../art`, then cut out and lip-synced. They carry an invisible SynthID watermark.
* Painted backdrops (skies, command centre, throne room): generated locally with Animagine XL 4.0 (CreativeML Open RAIL++-M), then retouched and upscaled with Real-ESRGAN. `tools/sky_panorama.py` turns the plates in `../art/sky` into the full-circle skies.
* Fonts: Dela Gothic One, Reggae One, Zen Antique, Bowlby One, Barlow Condensed (SIL Open Font License).

## Models

* `js/vyber_e.js`, `js/vyber_body.js`, `js/dock.js` — Vyber 5, the Hawk and the docking. `js/vehicles.js` — Swallow and Drill. `js/beast.js` — Gildora.
* `js/hud.js` — rings, lane arrows and gun sights: projections of light, used in every section.
* `js/human_build.js` sculpts Takeshi; `node tools/bake_human.mjs` (run in `vyber5-ep14`) turns it into `assets/models/riki.bin.gz`; `js/human.js` skins and animates it.
* `js/drawn.js` dresses that figure in drawings: front, back and side views from `art/characters/riki_*.webp`, laid over the body in its bind pose (`tools/riki_wear_atlas.py` makes the textures, `tools/bake_simple.mjs` the plain body of the red-jacket version). `rikitest.html` shows it next to the older, undrawn model; add `?suit` for the combat suit. File names still say `riki`, the hero's first name. Nagisa on foot is made the same way, with a figure and skeleton of her own: `tools/nagisa_build.mjs` sculpts her, `tools/nagisa_wear_atlas.py` lays the drawings on.
* `finale.html` — the finale on its own, from the power-up to the epilogue: the same scenes the episode plays.
* Viewers: `robot.html`, `beast.html`, `team.html`, `human.html`, `docktest.html`.

## Web copy

`python tools/pack_web.py OUT_DIR` (run in `vyber5-ep14`, needs the `soundfile` package) writes a copy with all sound in one MP3 bundle for phones and web hosting.
