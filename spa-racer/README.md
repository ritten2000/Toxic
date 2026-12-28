# Spa Racer

A single-seater racing prototype, with qualifying and races against twelve opponents, on a Spa-Francorchamps-inspired circuit. TypeScript, Three.js (WebGL 2) and Vite. All geometry, textures and shaders are generated in code; the car mesh comes from a Blender script, with a procedural fallback.

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # headless laps, physics, weather, tilt maths
npm run build    # type-check, lint and bundle to dist/
```

## Controls

| | Keyboard | Touch |
| --- | --- | --- |
| Steer | A / D or arrows | Slider or tilt |
| Power, brake | W / S or arrows | Right and left thumb zones; the pedals show while pressed |
| DRS (long straights, dry only) | Space or F | DRS pad |
| Camera | C | Camera |
| Back to track (deletes the lap) | R | Reset |
| Circuit map with advice per corner | M | Tap the small map |
| Livery 1, 2, 3 | 1, 2, 3 | Numbered buttons, top right |
| Pause, settings | P or Esc, H | Pause, Settings |

Holding the brake at a standstill reverses. Driving through the pit lane applies an 80 km/h limiter, and stopping there fits new tyres in 2.4 seconds.

URL options for testing: `?autostart&s=1000&v=200&camera=orbit&weather=heavy&quality=ultra&livery=monzaEspresso&autopilot`

## Your car

Before driving, the car stands on the grid in profile (`src/ui/Garage.ts`): pick a livery, a main sponsor (sidepods and rear wing) and a second sponsor (engine cover), and drag sideways to walk around it. Later it is under *Car* in the pause menu; during a race weekend the colours are fixed. The stickers are cells of the board atlas, placed by `sticker()` in `src/cars/LiverySystem.ts`.

- `ESCAPE` in `src/physics/VehiclePhysics.ts`: how easily a slow car drives out of grass and gravel. `SLIDE`: how far the tail steps out with the assists on.
- `src/vfx/SkidMarks.ts` rubber and furrows, `src/vfx/ContactShadow.ts` the dark contact with the ground, `updateClimb` in `src/main.ts` the camera that rises uphill.
- `AUDIO_GAIN.bangs`, `downBoom` and `downCrack` in `src/audio/AudioEngine.ts`: bangs when shifting down.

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

Qualifying (five minutes; a lap that has started may be finished) sets the grid, then 3, 5, 10 or 20 laps against all other liveries. Without qualifying you start last. *Changeable* weather starts dry and moves during the race.

- `src/race/Opponents.ts`: the opponents. They follow the racing line with a speed profile, not the full car physics. `LEVELS` is the pace per difficulty; `AI` holds the spread between drivers, the noise-driven mistakes, overtaking distance and the wear at which they pit.
- `src/race/RaceWeekend.ts`: phases, start lights, positions, gaps and classification.
- `src/race/PitBox.ts`: length of a stop and the automatic tyre choice.
- `src/race/OpponentCars.ts`: draws all opponents in two instanced draw calls per pass, from a simplified copy of the player's car.
- Best laps are kept apart for free driving, racing and the autopilot, per weather. Race results are kept per weather and distance; a race in which the autopilot drove does not count.

## Other tuning

- Speed: `CAR` in `src/physics/VehiclePhysics.ts` (power, `dragArea`, `liftArea`, `drsDrag`, `towDrag`, gears).
- Tyres: `COMPOUNDS` and `TYRE_LIFE_LAPS` in `src/physics/Tyres.ts`.
- Noise: `WORLD_SEED` in `src/core/Noise.ts` changes terrain, asphalt, gusts and the opponents together. The same seed always gives the same world.
- Corner advice: `src/track/CornerGuide.ts` works out gear, speed and braking point from the speed profile. The boards along the road and the circuit map use the same figures, for a dry road.
- Wheels: `drawnSpin` in `src/shaders/TyreTread.ts` limits how fast wheels are drawn turning, because 60 pictures a second would show faster ones standing still.
- Driving help: `src/controls/DriverAids.ts`, under Settings, Driving help. Steering help adds part of the angle a corner needs, brake help slows the car down in time. Touch devices start with Low steering help and High brake help, other devices with both off.
- Tilt steering: `src/controls/GyroController.ts` holds the angle for full lock, the filter and the speed-dependent curve. The centre follows the hands until the car first moves.
- Scenery: trees are painted in `src/core/TreeCards.ts`, the pits built in `src/track/PitComplex.ts`, the stands in `src/track/Grandstands.ts`.
- Trackside brands: `src/track/SponsorBoards.ts` paints all of them into one texture; rails, pit wall, grandstands, tyre stacks and the start bridge show them without extra meshes or draw calls. To use your own portrait on the DADDY CONTROL boards, put a cutout PNG in `public/boards/` and call `void setDaddyPortrait('boards/daddy.png')` in `src/main.ts`.
- Finished designs: `tools/bake_boards.py` cuts them from the source pictures into `public/boards/art.webp`, which replaces the drawn boards once it has loaded. `src/track/Billboards.ts` lists the rows of large posters and the bridges at the slow corners; `src/track/LedScreen.ts` is the screen above the grid (order and speed of the logos at the top).
- Raidillon: the grandstand is `src/track/RaidillonStand.ts`; `PAINTED_RUNOFF` in `src/track/SpaSpline.ts` sets where the run-off is painted tarmac instead of gravel.
- Lights: `src/track/StartLights.ts` follows the race start. `src/vfx/Glow.ts` draws the light around the start lights and the green DRS strips, also on Mobile; Balanced and Ultra add the bloom pass.
- Rubber: `LINE_DARKNESS` in `src/shaders/AsphaltPBR.ts` sets how dark the racing line is. Tyre marks follow the braking zones of the corner guide.
- Sound: `AUDIO_GAIN` in `src/audio/AudioEngine.ts`. The engines are a real recording, played at any pitch by `src/audio/GrainPlayer.ts` on the audio thread; wind, tyres, kerbs, rain and bangs are synthesised. Sound starts after the first tap and stops with the render loop. `python3 tools/bake_engine.py recording.mp3` prepares another recording (needs numpy and ffmpeg).
- Engine recording: cut from ["F1 practice 3 Melbourne GP 2012" by Ears68](https://freesound.org/s/150337/), released under CC0.

## Pause and lost graphics

`Engine.hold(reason, on)` stops the render loop completely while any reason is active: the pause sheet, another dialog or a lost WebGL context. When the browser hands the context back, `rebuildGraphics()` in `src/main.ts` draws the baked sky and reflections again and the race continues.
