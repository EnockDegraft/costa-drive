# Costa Drive

A 3D arcade car game in one HTML file. Built with [three.js](https://threejs.org/).

## Starting a game

The menu is one page per choice: game type, level, city, time of day, then car. Adventure levels already fix the city and time, so they skip those two pages.

## Modes

- **Adventure:** 12 levels across the four maps, with checkpoint dashes, coin runs, races, timed laps, a stunt show and police chases. Each gives up to three stars, and finishing a level opens the next.
- **Race:** 1, 3 or 5 laps against computer drivers on Easy, Medium or Hard, or against no rivals at all.
- **Two players:** split-screen racing on one keyboard, with or without computer drivers.
- **Free drive:** explore any map, find 40 coins, hit 8 ramps and score drifts. The level sets how much traffic there is.
- **Police chase:** grab 5 packages, then reach the hideout. More police join after each package. Stop near one for too long and you are busted.

## Maps

| Map | Length | What it is like |
|---|---|---|
| Palm Coast | 2.5 km | Seaside loop past villages, palms and beaches |
| Red Canyon | 3.3 km | Desert hairpins, stepped mesas and stone arches |
| Frost Ridge | 3 km | Snowy mountain pass with less grip |
| Harbour City | 3 km | Street circuit between tower blocks, best at night |

There are three cars, six paint colours, and day, sunset or night.

## Graphics

Everything is generated in code, apart from the small menu pictures, which are screenshots of the game. **Auto** (the default) watches the frame rate and lowers the quality until the game runs smoothly. **Fast** starts light, and **High** has bloom, sharper shadows and thick grass. Change it on the car page.

If the game is slow everywhere, check that hardware acceleration is on in the browser settings. The first menu page warns you when it is off.

## Play

Open `index.html` in a browser. There is no build step. You need an internet connection, because three.js and the font load from a CDN.

## Controls

| Action | One player | Player 1 | Player 2 |
|---|---|---|---|
| Drive | Arrows or WASD | WASD | Arrows |
| Drift (refills nitro) | Space | Space | Enter or / |
| Nitro | Shift or E | Left Shift or E | Right Shift or . |
| Put the car back on the road | R | R | Backspace |

C changes the camera, T the time of day, M turns sound on or off, and P or Esc pauses.

Touch devices get on-screen buttons (one player only). Best times and scores are saved in the browser, separately for each map.
