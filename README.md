# UNSW Sydney · Kensington in miniature

An unofficial, fan-made 3D diorama of UNSW Sydney’s Kensington campus. The model compresses distances for a single orbiting view. It is not a navigation map or an official university publication.

**[Explore the campus](https://minatoaquamk2.github.io/unsw-kensington/)** · [Standalone HTML](https://minatoaquamk2.github.io/unsw-kensington/unsw-kensington.html)

Ride alongside the L3 tram on Anzac Parade, follow the rising University Mall past the Quadrangle, and catch the graduation cap toss at the Scientia stairs. At Village Green, a blue path winds behind the Moya Dodd Stand. The grass beside the courts has its own birdwatching viewpoint.

## Controls

- Drag to orbit, scroll or pinch to zoom, double-click or double-tap to approach.
- **校园地标** jumps to a landmark; **观鸟** or **G** focuses on the Australian White Ibis, Crested Pigeon and Common Myna.
- **T** starts the 46-second tour. **B** tosses graduation caps. **N** switches day/night; the sun-to-moon slider sets the light continuously.
- **Space** pauses, **H** hides the overlay, **S** saves a clean PNG, and **R** returns to the panorama.
- Tap the **music note** to hear the original score *The Jacaranda Bell* (《楹树下的钟声》). Music is off until requested. Playback pauses when the tab is hidden.

The interface is in Chinese. Standard is fixed at 1920 × 1080 with 35% tilt-shift by default. Choose Auto, Lite (720p), or High (1440p) from the quality menu. Move tilt-shift to 0% for a sharp view.

![Village Green, the three campus birds and the Roundhouse, captured in the renderer](docs/campus-details.jpg)

## Build and run offline

Install Python 3 and Node.js 18 or newer. There are no npm packages or external art assets.

```sh
python3 tools/build.py
node tests/controls.cjs
```

Open `dist/unsw-kensington.html` in a WebGL 2 browser. It is byte-identical to `dist/index.html`. Either file works on its own without a server, external image requests or streamed audio.

The build concatenates the ordered source sections under `scene/` into one closure, checks the JavaScript, and embeds the music player and stereo MP3. Geometry, wildlife, motion, GLSL ES 3.00 shaders and controls are implemented directly, without a 3D library. The controls test exercises the built app with a DOM/WebGL shim, not a GPU.

The recorded loop is included. To optionally synthesize it again, run `python3 music/compose.py` with NumPy, SciPy and FFmpeg (libmp3lame). The 47-second file includes two half-second handles around the 46-second loop. `node tests/music.cjs` uses FFmpeg and a simulated audio controller to check decoding, loop edges, start/stop and recovery.

## Visual references

All scenery and bird models are procedural. These sources informed the design; no reference photography or map images are bundled.

- [UNSW campus map](https://www.unsw.edu.au/content/dam/pdfs/estate-management/general/2026-10-kensington-campus.pdf) and [Village Green redevelopment](https://www.unsw.edu.au/estate/campus-development/projects/village-green-redevelopment)
- [Sam Crawford Architects · Moya Dodd Grandstand](https://samcrawfordarchitects.com.au/project/unsw-village-green-moya-dodd-grandstand), [TCL · Village Green](https://tcl.net.au/projects/unsw-village-green) and [TZG · Roundhouse](https://tzg.com.au/project/unsw-roundhouse/)
- [Australian Geographic · Campus birds](https://www.australiangeographic.com.au/nature-wildlife/2018/04/the-birds-youre-likely-to-see-on-your-university-campus/) and BirdLife Australia: [Australian White Ibis](https://birdlife.org.au/bird-profiles/australian-white-ibis/), [Crested Pigeon](https://birdlife.org.au/bird-profiles/crested-pigeon/), [Common Myna](https://birdlife.org.au/bird-profiles/common-myna/)
