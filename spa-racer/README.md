# Spa Racer

A single-seater time-trial prototype on a Spa-Francorchamps-inspired circuit. TypeScript, Three.js (WebGL 2) and Vite. All geometry, textures and shaders are generated in code; the car mesh comes from a Blender script, with a procedural fallback.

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
| Livery 1, 2, 3 | 1, 2, 3 | Numbered buttons, top right |
| Pause, settings | P, H | Settings |

Holding the brake at a standstill reverses. Driving through the pit lane applies an 80 km/h limiter, and stopping there fits new tyres.

URL options for testing: `?autostart&s=1000&v=200&camera=orbit&weather=heavy&quality=ultra&livery=monzaEspresso&autopilot`

## Quality presets

| | Mobile | Balanced | Ultra |
| --- | --- | --- | --- |
| Pixel ratio cap | 1.5 | 1.75 | 2 |
| Shadow map | 1024 | 2048 | 4096 |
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
