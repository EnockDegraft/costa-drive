# Costa Drive

**[Play Costa Drive](https://costadrivegame.vercel.app/)** on a computer, tablet or phone. There is nothing to install.

A 3D arcade car game for the browser, created by **De-Graft**. Built with [three.js](https://threejs.org/).

## Starting a game

The main menu has **Play**, **Garage**, **Drivers**, **Settings** (graphics, sound and camera) and **About** (controls and credits). It works with a mouse, touch, or the arrow keys, Enter and Esc. Play offers the four games, then four screens: the map with its time of day, the driver, the car, and the race setup with the difficulty, laps and players. On the setup screen you can also press the map, driver or car to change just that one. Adventure shows its 12 levels in place of the maps, because each level fixes its own map and time.

Look around with the pictures or the left and right arrow keys, swipe through the maps, and drag to turn a driver or a car. Nothing is chosen until you press the main button.

## Modes

- **Adventure:** 12 levels across the four original maps, with checkpoint dashes, coin runs, races, timed laps, a stunt show and police chases. Each gives up to three stars, and finishing a level opens the next.
- **Race:** 1, 3 or 5 laps against computer drivers on Easy, Medium or Hard, or against no rivals at all.
- **Two players:** split-screen racing on one keyboard, with or without computer drivers.
- **Free drive:** explore any map, find 40 coins, hit 8 ramps and score drifts. The level sets how much traffic there is.
- **Police chase:** grab 5 packages, then reach the hideout. More police join after each package. Stop near one for too long and you are busted.

## Maps

| Map | Length | What it is like |
|---|---|---|
| Palm Coast | 2.5 km | Seaside loop past palm avenues, small hotels and beach clubs, with a pier of huts over the water |
| Red Canyon | 3.3 km | Desert hairpins inside a ring of layered cliffs, with rock towers, a telegraph line, a filling station and tumbleweed |
| Frost Ridge | 3 km | Snowy mountain pass through deep forest, with a working chairlift. The ploughed middle of the road grips better than its edges |
| Harbour City | 3 km | Street circuit under neon signs and an elevated railway, with a container port. It rains at night |
| Ghana Road | 1.9 km | Accra: from Neoplan Station by Abeka, Lapaz and Ofankor to Pokuase, then back down the N6 through the Pokuase Interchange, Taifa Junction, Dome, Achimota, Apenkwa and Caprice to Kwame Nkrumah Circle. The N1 is the short cut. You can drive over and under six flyovers (overheads) |

Each map can be driven by day, at sunset or at night. The tarmac turns damp and reflective at night. Clouds drift and shade the ground, plants sway in the wind, and each map has its own light and weather: blowing dust, snowfall and northern lights, or rain.

## Cars

| Car | Character |
|---|---|
| Comet | Balanced coupe. Predictable, easy to place in a corner |
| Mako | Light, fast and high-revving. Changes gear quickly and slides the most |
| Badger | Heavy off-roader. Strong at low revs, slower to turn, barely slowed by loose ground |

There are six paint colours. The figures in the garage (top speed, 0 to 100 km/h, cornering, braking, off-road and nitro) are the game's own: `tests/handling.js` drives each car and checks them.

## Drivers

| Driver | Quality | Effect |
|---|---|---|
| Kojo | Fast Driving | 1.5% more top speed |
| Enock | Fast Driving | 3% more acceleration |
| Sam | Best Controls | 2.5% more grip |

Turn on **Two players** on the driver or setup screen of a race. In a two-player race each player has their own driver, and the choices are remembered. The driver sits in the car with both hands on the wheel, steers, leans in corners, moves under braking and power, and jolts in a crash. Rivals, police and traffic cars have no visible driver.

Each driver is a file in `drivers/`, loaded only when needed. If one is missing or cannot load, the menu says so and the car drives with an empty seat.

## Driving

- **Engine:** each car has its own gears and power curve, and the engine sound follows the revs.
- **Grip:** tarmac, wet tarmac, snow, grass and sand all hold differently. Too much power on a loose surface spins the wheels. Tyres go light over a crest and grip harder in a dip.
- **Drifting:** press the drift key while turning, or tap the brake at speed. Steer in to widen the slide and steer against it to straighten up. Tyre smoke and skid marks follow how much the tyres really slip.
- **Suspension:** the body dives, squats and leans, and each wheel follows the ground under it.
- **Nitro:** lasts about 2.6 seconds. It refills slowly on its own and much faster while drifting.

## Cameras

Press C, or use **Change camera** on the pause screen: chase, far, close, hood and cockpit. The choice is remembered. In split screen it applies to both players. If the device asks for reduced motion, camera shake, lean and speed effects are turned off.

## Graphics

The maps are laid out in code and covered with photo-scanned surfaces and leaves from `surfaces.js` (phones and tablets load the half-size `surfaces-small.js`). Without that file the game draws its own simpler surfaces. The people beside the road and in the grandstand come from `people.js`; without it four maps are empty and Ghana Road uses simple figures. The cars are 3D models, credited below, and the menu pictures are taken from the game itself. **Auto** (the default) watches the frame rate and lowers the quality until the game runs smoothly. **Fast** starts light, and **High** has bloom, wet-road reflections, soft contact shadows and thick grass. Change it in Settings.

If the game is slow everywhere, check that hardware acceleration is on in the browser settings. The main menu warns you when it is off. On slow devices the main menu shows a picture of the car in place of the live 3D one.

## Play

The live game is at [costadrivegame.vercel.app](https://costadrivegame.vercel.app/). To run your own copy, open `index.html` in a browser, and keep the other `.js` files, `menu.css` and the `drivers` and `menu` folders beside it. There is no build step. You need an internet connection, because three.js and the font load from a CDN.

On a phone, choose **Add to Home Screen** in the browser menu to get an icon and play without the browser bars. Browsers that allow it also have a **Full screen** choice in Settings.

## Controls

| Action | One player | Player 1 | Player 2 |
|---|---|---|---|
| Drive | Arrows or WASD | WASD | Arrows |
| Drift (refills nitro) | Space | Space | Enter or / |
| Nitro | Shift or E | Left Shift or E | Right Shift or . |
| Put the car back on the road | R | R | Backspace |

C changes the camera, T the time of day, M turns sound on or off, and P or Esc pauses.

Touch devices get on-screen buttons (one player only). Best times and scores are saved in the browser, separately for each map.

## Files

- `index.html`: the game.
- `cars.js`: the packed car models. It is generated, so do not edit it by hand.
- `ghana.js`: the whole Ghana Road map: its places, roads, buildings, signs and clean-up. `index.html` adds it to the map list. Without this file the game still runs, with the other four maps.
- `menu.js`, `screens.js`, `menu.css`, `menu/`: the loading screen, the main menu, the map, level, driver, car and setup screens, and their pictures.
- `app.webmanifest`: the name and icon used on a phone's home screen.
- `tools/`: the scripts that build `cars.js` from the source model, and `menu_pictures.js`, which retakes the menu pictures. After changing `surfaces.js`, run `shrink_surfaces.py` to update `surfaces-small.js`.
- `tests/`: browser tests. See [tests/README.md](tests/README.md).
- `CREDITS.md`: credits and licence for the car model (CC BY 4.0).
