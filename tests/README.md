# Tests

These open the real game in headless Chromium and drive it. You need Node.js 18 or newer.

## Set up once

```bash
cd tests
npm install
npx playwright install chromium
```

## Run everything

```bash
npm test
```

This takes several minutes and ends with an error code if anything failed. It runs three browsers at a time. On a smaller machine, use `JOBS=1 npm test`.

## Run one part

| Command | What it checks |
|---|---|
| `node maps.js "Palm Coast" Night` | Race, ramps, coins and police chases on a map (all maps if you give no name) |
| `node adventure.js 1 8` | Plays the given Adventure levels (all 12 if you give none) |
| `node start.js load` | The loading bar against real downloads, and what happens when a needed file is missing |
| `node start.js home` | The main menu by keyboard and mouse, Settings, Garage and Drivers, and the fit on seven screen sizes |
| `node menus.js` | The map, level, driver, car and setup screens on desktop and phone, starting each mode, Adventure unlocking, and the fit on seven screen sizes |
| `node journey.js maps "Ghana Road"` | Every mode on that map, started through the real screens, then driven, restarted and quit (all maps if you give no name) |
| `node journey.js saved` | Records, stars and settings from an older version are kept, and a damaged save does not stop the game |
| `node journey.js keys` | The whole way without a mouse, and no movement for people who ask for less motion |
| `node journey.js hurry` | Double clicks, Escape while loading, and turning the phone on the way |
| `node journey.js pictures` | Pictures load only when needed, and the menus work without them |
| `node journey.js smooth` | Shaders are ready before a race starts, a paused game stops drawing, and phones load the small road photos |
| `node journey.js memory` | Going round all the screens and into races leaves nothing behind |
| `node drivers.js menu` | Choosing a driver by mouse, keyboard and touch, on five screen sizes, and that the choice is kept |
| `node drivers.js car kojo` | That driver in all three cars: head clear of the roof, hands on the wheel at full lock, and moving with braking, power, corners and crashes |
| `node drivers.js faults` | The game without one driver file or without `drivers.js`, two players with different drivers, and no memory left behind |
| `node people.js` | People on every map, none on a road, and the game with that file missing or damaged |
| `node surfaces.js` | Photo surfaces on every map, and the game with that file missing or damaged |
| `node split-screen.js` | Two-player controls and all five cameras |
| `node ghana-road.js` | Ghana Road is an extra map: its place in the map list, every mode, its own records, and the game without its file |
| `node flyovers.js` | Ghana Road's six flyovers: drive over each one both ways and at speed, drive under it, lean on its rails, hit it from every side to check that it never bounces the car, and check that the police follow |
| `node map-switch.js` | Switching through all maps three times: each rebuilds the same and leaves nothing in memory |
| `node handling.js` | That the garage figures are true, launch, corners, drifts, tyre load, nitro and wall recovery for each car |
| `node frame-rate.js` | Same movement at 30, 60 and 144 frames a second |
| `npm run layout -- <commit>` | Tracks, ramps, coins and houses have not moved since that commit |
| `npm run perf` | Prints the drawing load of each quality tier. A report, not a pass or fail |

Screenshots are saved in `tests/shots/`.

## Good to know

- The driving bot is simple, so it can lose a police chase by bad luck. A map passes if the bot escapes at least once, and a chase level gets three tries.
- Headless Chromium draws without a graphics card. These tests cannot tell you how fast the game runs on a real one.
