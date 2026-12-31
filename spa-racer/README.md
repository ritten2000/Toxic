# Spa Brace

A single-seater racing prototype, with free driving, qualifying and races against up to twelve opponents, on a Spa-Francorchamps-inspired circuit. TypeScript, Three.js (WebGL 2) and Vite. All geometry, textures and shaders are generated in code; the car mesh comes from a Blender script, with a procedural fallback.

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # headless laps, physics, weather, tilt maths
npm run build    # type-check, lint and bundle to dist/
```

Play it at https://ritten2000.github.io/Spa-Brace/. The site is the content of `dist/` on the branch `gh-pages`; the source is on `main`.

## Controls

| | Keyboard | Touch |
| --- | --- | --- |
| Steer | A / D or arrows | Slider or tilt |
| Power, brake | W / S or arrows | Right and left thumb zones; the pedals show while pressed |
| DRS (long straights, dry only) | Space or F, also up to 600 m before a zone | DRS pad, or slide the throttle thumb up |
| Camera | C | Camera |
| Back to track (deletes the lap) | R | Reset |
| Circuit map with advice per corner | M | Tap the small map |
| Call a pit stop, or cancel it | B | Pit stop |
| End a free drive | | Finish |
| Pause, settings | P or Esc, H | Pause, Settings |

Holding the brake at a standstill reverses. Driving through the pit lane applies an 80 km/h limiter, and stopping there fits new tyres in 3 seconds. The car drives itself to its own garage, and a gold edge around the picture shows that it has the wheel.

URL options for testing: `?autostart&s=1000&v=200&camera=orbit&weather=heavy&quality=ultra&livery=monzaEspresso&autopilot`

## Your car

Before driving, `src/ui/Garage.ts` walks through four steps: *Driver* (name, number of at most two digits, livery), *Sponsors*, *Setup* (steering and brake help, weather, tyres) and *Opponents* (0, 3, 6 or 12, their pace, laps, grid). *Start now* skips the rest. While driving, the colours are fixed.

- `src/cars/Decals.ts` places logos, name and number. They are painted into the lacquer by the livery shader, so they follow the bodywork; `tools/bake_decals.py` makes `public/boards/decals.webp`. Red, yellow and white keep the colours of the drawings; a colour that would vanish against the paint turns light or dark. Next to the trackside brands there are seven logos for the car only: Stance Racing, 08, Works and Spec, and Flavie Racing, Works and Spec.
- `src/cars/DriverFigure.ts`, `HelmetArt.ts` and `SteeringWheel.ts`: the driver, the helmet with name and number, and the wheel with its working display.
- `tools/bake_brand.py` makes the game's logo and icon in `public/brand/`.
- `ESCAPE` in `src/physics/VehiclePhysics.ts`: how easily a slow car drives out of grass and gravel. `SLIDE`: how far the tail steps out with the assists on.
- `src/vfx/SkidMarks.ts` rubber and furrows, `src/vfx/ContactShadow.ts` the dark contact with the ground, `updateClimb` in `src/main.ts` the camera that rises uphill.
- `SETUP`, `STEP`, `POINTS` and `CUP_PRIZE` in `src/career/Career.ts`: the free setup of a career car, and the cups.
- `TOW`, `FOLLOW` and `WARM_FROM` in `src/career/Missions.ts`, `WARM` and `MISSION_PRIZE` in `src/career/Career.ts`: what the boss asks and pays.
- `src/online/Account.ts`: the player code. The career is also kept in a small database with five functions (create, load, save, delete, list of best laps); its public key gives access to nothing else. Without a connection the game goes on with the copy on the device.
- `src/career/Friends.ts`: opponents who drive at the speed of the best dry lap of a friend from the online list.
- `DRAG` in `src/track/DragStrip.ts`, `DRAG_WINS` and `TOO_EARLY` in `src/race/RaceWeekend.ts`, `DRAG_CAR` in `src/career/Career.ts`: the drag race: place and length, runs to win, the cost of a false start, and how strong the opponent is.
- `TOUR` in `src/main.ts`: the camera round over the grid before the start.
- `AUDIO_GAIN.shiftDown` and `SHIFT` in `src/audio/AudioEngine.ts`: the crack of a gear down. `HAIRPIN` in `src/physics/VehiclePhysics.ts`: extra grip and steering lock in slow bends.

## Quality presets

| | Mobile | Balanced | Ultra |
| --- | --- | --- | --- |
| Pixel ratio cap | 1.5 | 1.75 | 2 |
| Shadow map | 1024 | 2048 | 4096 |
| Crowd | 60 % | 85 % | 100 % |
| Opponents in full detail up to | 14 m | 28 m | 60 m |
| Trees | 35 % | 70 % | 100 % |
| HDR, bloom, visor rain | Off | On | On |
| Planar wet reflections | Off | Off | On |
| Car reflections by default | Static | Dynamic, 128 px | Dynamic, 256 px |
| View distance of scenery | 0.65x | 1x | 1.6x |

Touch devices start on Mobile. Dynamic resolution lowers the pixel ratio when the frame rate drops below 54.

All values live in `src/core/QualityPresets.ts`. In order of effect on frame rate:

1. `maxDpr`, `minDprScale`: rendered pixels. The largest cost on phones.
2. `treeDensity`, `viewDistance`: instances and triangles. Per-type hide and LOD distances are in `RANGE` in `src/track/EnvironmentInstancer.ts`.
3. `shadowMapSize`, `treeShadows`: a second pass over the scenery.
4. `dynamicReflections`, `probeSize`, `probeInterval`: car reflections. Dynamic draws one cube face every `probeInterval` frames; Static uses only the baked sky.
   The on-screen toggle overrides the preset.
5. `planarReflections`, `postProcessing`, `msaaSamples`: Ultra and Balanced extras.

Surface looks: `ASPHALT_LOOK` in `src/shaders/AsphaltPBR.ts` and the `LIVERIES` object in `src/cars/Liveries.ts` (colours, finishes, stripes in metres, rims, carbon).

Trees, bushes, barriers, fences, tyre stacks, crowd, masts and cones are GPU-instanced per sector, then culled by distance and by the view frustum. The settings panel shows draw calls, triangles and drawn instances. Lights are one sun with shadows, a hemisphere light and image-based light baked from the procedural sky; floodlight masts glow in a storm but do not light the road.

## On a phone, without an app store

*Play it as an app* on the title screen puts the game on the home screen: Chrome shows its own dialog, on an iPhone a sheet explains the steps. The icon opens it full screen, also without a connection.

- `src/core/Phone.ts`: keeps the screen on while driving, fills the screen in landscape on Android, and vibrates on kerbs, gear changes and bumps (Android only; Safari has no vibration for web pages).
- `public/sw.js` is the offline copy. `vite.config.ts` fills in the file list and a version at every build. With a connection the page always comes from the network, so updates show at once.
- `public/manifest.webmanifest` holds name, icons and orientation; `tools/bake_icons.py` makes the icon sizes.

## Native app with Capacitor

`capacitor.config.json` is ready, and the bundle uses relative URLs. Capacitor itself is not installed yet:

```sh
npm install @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npm run build && npx cap add ios && npx cap add android && npx cap sync
```

Then change `appId`, lock both projects to landscape, and add `NSMotionUsageDescription` to the iOS `Info.plist` for tilt steering. In a browser, tilt needs HTTPS.

## Blender assets

See `blender/ASSET_CONTRACT.md` and `blender/export_checklist.md`.

## Ghost race

- Every clean lap you drive yourself in one kind of weather is recorded (`src/race/Ghost.ts`): track position, lateral offset and heading, five times per second. The best lap per weather is kept in `localStorage`.
- **Share this lap** puts the whole lap in the link, after `#ghost=`: about 1,200 characters, no server. Browsers do not send the part after `#` to the web host.
- Whoever opens the link gets the same weather and a translucent rival without collisions. The time next to the lap counter becomes the gap to that rival.
- Settings, *Ghost race*: race against nobody, your own best lap, or the friend from the link.
- The decoder rejects damaged links, other track layouts and impossible laps. It cannot prove that a lap was really driven, so do not use it for prizes or rankings.
- `GhostCar.ts` holds the look: `OPACITY`, `FAR_OPACITY` and the glow in `setLivery`.

## Race weekend

Qualifying (five minutes; a lap that has started may be finished) sets the grid, then 3, 5, 10 or 20 laps against the opponents you chose. Without qualifying you start last. *Changeable* weather starts dry and moves during the race.

- `src/race/Opponents.ts`: the opponents. They follow the racing line with a speed profile, not the full car physics. `LEVELS` is the pace per difficulty; `AI` holds the spread between drivers, the noise-driven mistakes, overtaking distance and the wear at which they pit.
- `src/race/RaceWeekend.ts`: phases, start lights, positions, gaps and classification.
- `STOP_FROM_LAPS` and `STOP_PENALTY` in `RaceWeekend.ts`: from 20 laps at least one pit stop is compulsory; without it 60 seconds are added.
- `src/race/PitPilot.ts`: after *Pit* the car drives itself into the lane, stops, and hands over again on the way out.
- After qualifying, a sheet shows the grid with rows and times, and the button to the race.
- `src/race/PitBox.ts`: length of a stop and the automatic tyre choice.
- `src/track/PitTeam.ts`: the people who change the wheels, and the moments of a stop. Each team has its own box: `pitBox` in `SpaSpline.ts`.
- `SHOW` in `src/cars/Articulation.ts`: how far the body moves on its springs on screen.
- `src/race/OpponentCars.ts`: draws all opponents in two instanced draw calls per pass, from a simplified copy of the player's car.
- Best laps are kept apart for free driving, racing and the autopilot, per weather. Race results are kept per weather and distance; a race in which the autopilot drove does not count.

## Free drive, film and best laps

- A free drive also starts with the lights, with or without opponents. *Finish* ends it and shows the laps; from there the film can be watched.
- `src/race/Replay.ts` records the last minutes of the drive in memory; `src/ui/FilmBar.ts` has pause, speed, scrubbing and the cameras. The film is not saved, and shows the weather of the moment you watch it.
- `src/race/LapLog.ts` keeps the last 200 laps and the ten best per weather on this device. A lap counts when you drove all of it yourself, inside the white lines, in one kind of weather.

## Other tuning

- Speed: `CAR` in `src/physics/VehiclePhysics.ts` (power, `dragArea`, `liftArea`, `drsDrag`, `towDrag`, gears).
- Tyres: `COMPOUNDS` and `TYRE_LIFE_LAPS` in `src/physics/Tyres.ts`.
- Noise: `WORLD_SEED` in `src/core/Noise.ts` changes terrain, asphalt, gusts and the opponents together. The same seed always gives the same world.
- Corner advice: `src/track/CornerGuide.ts` works out gear, speed and braking point from the speed profile. The boards along the road and the circuit map use the same figures, for a dry road. `buildCountdown` in `src/track/TrackBuilder.ts` places the 200, 150, 100 and 50 metre boards and the arrows, always on the outside of the corner.
- Wheels: `drawnSpin` in `src/shaders/TyreTread.ts` limits how fast wheels are drawn turning, because 60 pictures a second would show faster ones standing still.
- Driving help: `src/controls/DriverAids.ts`, under Settings, Driving help. Steering help adds part of the angle a corner needs, brake help slows the car down in time. Brake help goes from Off through Light, Medium and Strong to Full. Touch devices start with Low steering help and Strong brake help, other devices with both off.
- Rain: `WET_GRIP` in `src/physics/TrackSurface.ts` and the `wet` value per compound in `src/physics/Tyres.ts`. `tile` in `PuddleField` sets the size of the puddles. `splash()` in `src/vfx/ParticleSystem.ts` throws up the water at the tyres.
- Tilt steering: `src/controls/GyroController.ts` holds the angle for full lock, the filter and the speed-dependent curve. The centre follows the hands until the car first moves.
- Scenery: trees are painted in `src/core/TreeCards.ts`, the pits built in `src/track/PitComplex.ts`, the stands in `src/track/Grandstands.ts`.
- Trackside brands: `src/track/SponsorBoards.ts` paints all of them into one texture; seventeen brands and nine large posters; rails, pit wall, grandstands, tyre stacks and the start bridge show them without extra meshes or draw calls. To use your own portrait on the DADDY CONTROL boards, put a cutout PNG in `public/boards/` and call `void setDaddyPortrait('boards/daddy.png')` in `src/main.ts`.
- Finished designs: `tools/bake_boards.py` cuts them from the source pictures into `public/boards/art.webp`, which replaces the drawn boards once it has loaded. `src/track/Billboards.ts` lists the rows of large posters and the bridges at the slow corners; `src/track/LedScreen.ts` is the screen above the grid (order and speed of the logos at the top).
- Raidillon: the grandstand is `src/track/RaidillonStand.ts`; `PAINTED_RUNOFF` in `src/track/SpaSpline.ts` sets where the run-off is painted tarmac instead of gravel.
- Lights: `src/track/StartLights.ts` follows the race start. `src/vfx/Glow.ts` draws the light around the start lights and the green DRS strips, also on Mobile; Balanced and Ultra add the bloom pass.
- Rubber: `LINE_DARKNESS` in `src/shaders/AsphaltPBR.ts` sets how dark the racing line is. Tyre marks follow the braking zones of the corner guide.
- The port of the kart: `BRIDGE` in `src/kart/KartBridge.ts` (how high the leaves go and how long), `CRANE` and the puddles in `src/kart/KartQuay.ts`. Models come in by name through `HEROES` in `src/kart/KartQuayside.ts`; without a file the built shape stands there. `python blender/build_haven.py gate|crane|arch drawing` makes the gate, the crane and the arch before the tunnel from a drawing with four views.
- Bruges: `python blender/build_brugge.py gate drawing` makes the city gate that the road goes through (`track.port`), `… houses drawing row-drawing` the thirteen houses; `src/kart/KartBruges.ts` puts them along the street. Water behind the wheels: `src/kart/KartSpray.ts`; how much of it reaches the lens is `film.wet` in `src/kart/main.ts`.
- The belfry of Bruges: `python blender/build_brugge.py belfry drawing` makes the tower and its halls; `BELFRY` in `src/kart/KartTrack.ts` places the wooden road round it, `src/kart/KartBelfry.ts` builds its beams and `src/kart/KartLace.ts` hangs the lace that karts tear through. `tools/bake_bells.py` rings the bells (`public/audio/belfort.mp3`): bells and tune are our own.
- Market day in Bruges (stalls, terraces, bicycles, flowers): `src/kart/KartMarket.ts`; `YARDS` are the open places it fills. The hall with its neon arches and searchlights: `neon`, `lines` and `searchlights` in `src/kart/KartHall.ts`.
- Sound: `AUDIO_GAIN` in `src/audio/AudioEngine.ts`. The engines are a real recording, played at any pitch by `src/audio/GrainPlayer.ts` on the audio thread; the gears down are recordings too; wind, tyres, kerbs and rain are synthesised. Sound starts after the first tap and stops with the render loop. `python3 tools/bake_engine.py recording.mp3` prepares another recording (needs numpy and ffmpeg).
- Engine recording: cut from ["F1 practice 3 Melbourne GP 2012" by Ears68](https://freesound.org/s/150337/), released under CC0.
- Kart, waffles on the cake stands: ["Belgian waffles draft" by Rixael](https://sketchfab.com/3d-models/belgian-waffles-draft-a8d00d5e6f6f4703ae41fd146025cd2c), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), adapted by `blender/pack_waffles.py` (parts joined, texture coordinates removed) and browned in `src/kart/KartServing.ts`. The start screen of the kart names the maker; keep that line.
- Kart, cobbles of the towns: ["Parking area in Antwerp Belgium" by wimwouters](https://sketchfab.com/3d-models/parking-area-in-antwerp-belgium-036f11046b344a5b817251355b9f8b61), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), turned into a seamless picture with relief by `blender/bake_kasseien.py` and `blender/weave_kasseien.py`. `src/kart/KartCobbles.ts` also says where the karts rattle.
- Kart, the bronze racer on the city gate of Brussels: shape and colour made by `blender/turn_manneke.py` from a drawing of his four sides.
- Gears down: cut by `tools/bake_shifts.py` from a recording supplied by the owner of the game.
- Engineer: when he speaks and what he says is in `src/race/Engineer.ts`. His voice: recordings supplied by the owner of the game (Google AI Studio), in `tools/voice/`, put on the radio by `tools/bake_voice.py`. Voice of the team boss (`boss*.mp3`): made with [elevenlabs.io](https://elevenlabs.io), for non-commercial use only. His portrait was supplied by the owner of the game.
- Pit crew: `src/track/People.ts` poses and dresses the people, `src/track/PitTeam.ts` gives them their work at a stop and `src/track/PitCrew.ts` those who stand in the garages. Their bodies come from [MakeHuman](http://www.makehumancommunity.org/) (CC0), prepared by `tools/bake_people.py <assets folder of the npm package ara3d-data>` (needs numpy, scipy, pillow and fast-simplification).
- Updates: every build writes `version.json`; `src/core/Updates.ts` compares it whenever the game comes back into view. The title screen then reloads by itself, a race in progress offers "Load the new version" in the pause menu. The version stands under the fps counter.

## Pause and lost graphics

`Engine.hold(reason, on)` stops the render loop completely while any reason is active: the pause sheet, another dialog or a lost WebGL context. When the browser hands the context back, `rebuildGraphics()` in `src/main.ts` draws the baked sky and reflections again and the race continues.
