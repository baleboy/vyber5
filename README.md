# VYBER 5

A playable demo level inspired by the giant robo anime of the 70s.
Episode 14: *City in Flames! Unleash the Star Blade!*

![Vyber 5 holds its barrier against Gildora's Hell-Core Blaster](screenshot.jpg)

Takeshi sprints for the launch chute, changes into his suit in mid-air, drops into the jet, fires it up switch by switch, escapes through a tunnel under the lake, dives nose first into the head of the giant robot and takes on the mechabeast Gildora, with Nagisa in the Swallow and Goro in the Drill. It lasts about six minutes and runs in the browser.

## Play

**[Play it in the browser](https://baleboy.github.io/vyber5/)**, on a computer or a phone held sideways.

To run it on your own machine:

```sh
git clone https://github.com/baleboy/vyber5.git
cd vyber5/game
python3 -m http.server
```

Then open http://localhost:8000 in a browser with WebGL2, such as Chrome. There is nothing to build or install.

| Key | Action |
| --- | --- |
| Arrows / WASD | steer, dodge, choose |
| Space / Enter | act, guard, fire, confirm |
| Tab | skip the current scene |
| V, F, M | 4:3 television frame, fullscreen, mute |

On a touch screen, drag on the left half to steer and tap on the right to act. A gamepad works too.

The full guide to the controls, weapons and enemy attacks is in [game/README.md](game/README.md).

## What is in here

* `game/` — the game: plain JavaScript modules and [three.js](https://threejs.org), with its own shaders, models and effects.
* `game/*.html` — besides the game, viewers for the robot, the beast, the team machines and the characters.
* `art/` — design sheets, prompts and style tests, including rejected ones.

Every push to `main` updates the online version (`.github/workflows/pages.yml`).

## Credits

Made with [Claude Code](https://claude.com/claude-code). The 2D characters were generated with Google Gemini. Libraries, fonts, soundfont and image tools are listed with their licenses in [game/README.md](game/README.md).
