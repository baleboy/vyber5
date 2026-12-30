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
| Arrows / WASD | steer, fly, choose, ignition switches |
| Space / Enter | shout, guard, fire, confirm, advance dialogue |
| Tab | skip the current scene |
| V | 4:3 television frame |
| F / M | fullscreen / mute |

A gamepad works too (stick or d-pad, A).

* **Launch** — rings, switches, thrust, saucers and docking fill LAUNCH SYNC. It sets your starting Fighting Spirit, and a sync of 80% or more adds 15% attack power.
* **Shout** — press Space as the ring closes when Riki calls the weapon. A Burning Shout hits hardest.
* **Guard** — same timing when the enemy strikes. A perfect guard cuts the damage to 12%.
* The bone mask deflects beams, so crack it with the Spiral Knuckle. The red core behind it hates the Photon Blazer. Thunder shorts out a charging Hell-Core.

URL extras: `?auto` lets the game play itself, `?scene=battle` (title, prologue, card, base, chute, ignition, flight, docking, battle, epilogue, results) jumps to a scene.

## Credits

* Engine: three.js r188 (MIT, `vyber5-ep14/lib/three.LICENSE`). Models, toon/gouache shaders, effects, sound effects and score were made for this project.
* Voices: VOICEVOX:青山龍星, VOICEVOX:剣崎雌雄, VOICEVOX:ちび式じい, VOICEVOX:麒ヶ島宗麟, VOICEVOX:中部つるぎ, VOICEVOX:白上虎太郎. Each voice has its own terms of use; check them before any commercial release.
* Music rendered with the GeneralUser GS soundfont (S. Christian Collins).
* 2D cels and painted backdrops: generated locally with Animagine XL 4.0 (CreativeML Open RAIL++-M), then retouched, cut out and upscaled with Real-ESRGAN.
* Fonts: Dela Gothic One, Reggae One, Zen Antique, Bowlby One, Barlow Condensed (SIL Open Font License).
