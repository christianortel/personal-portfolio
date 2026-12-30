# Ortel City

Explore Christian Ortel’s portfolio as a 3D city. Walk into the bank for data analysis, try a project at Code Studio, or head to the arcade for a game.

**[Enter Ortel City](https://christianortel.com/)** · [Classic portfolio](https://christianortel.com/portfolio) · [Project gallery](https://christianortel.com/projects) · [Résumé](https://christianortel.com/resume)

[![Ortel City with a playable character facing City Hall, a bicycle and a line of coins on the street](public/og/city-v3.jpg)](https://christianortel.com/)

## Take a lap

Choose **Guided tour** for a camera ride through the city. To pick your own route, choose **Explore the city** and open the map. Visit Code Studio, open a project, then return to the street and find the arcade.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Move | WASD or arrow keys | Tap the street or use the joystick |
| Look around | Drag | Drag |
| Enter a building | Click its pin or press E at the door | Tap its pin |
| Map, missions and résumé | Press P | Tap the phone |

Prefer to go straight to the work? The [collection reader](https://christianortel.com/?view=portfolio&section=collection) skips the 3D scene. In the [classic portfolio](https://christianortel.com/portfolio), scroll to flip the ID badge and open the featured projects.

## Running locally

The site uses React 19, TanStack Start, TypeScript, Vite, Tailwind and Three.js. Nitro builds the production Cloudflare Worker.

Use Node 22.20 or a compatible newer release.

```sh
npm ci
npm run dev
npm test
npx tsc --noEmit
npm run lint
npm run build
```

The development server defaults to port 8080. The build writes the Worker and public assets under `.output`.

## More ways to explore

The homepage serves the city at `/` and the classic site lives at `/portfolio`. Project filters, rooms and demos have shareable URLs. Progress stays in the browser. Export your passport before switching devices.

The classic portfolio shows Christian’s photo badge immediately. Scroll to flip the Three.js lanyard over and reveal a QR code for his HOO.be profile. The badge also responds to horizontal drags. The Flip badge and Show photo controls work with a keyboard, when motion is paused and without WebGL 2. Select the reverse to open the profile. The site respects reduced motion.

Orbit Run is an optional timing game. Start the orbit and use Space, the capture button or a tap on the playfield to collect a signal as the satellite crosses the blue arc. Escape closes a project or game. Ctrl+K or Cmd+K opens quick links.

The other classic routes are `/projects`, `/resume`, `/about` and `/contact`. The PDF remains available at `/christian-ortel-resume.pdf`.

The featured strip opens the classic project viewer. Choose a category to limit the viewer to matching projects. The previous and next buttons and left and right arrow keys cycle through that selection.

## Check the project gallery

Run `node scripts/check-gallery.mjs` before sharing the [gallery](https://christianortel.com/projects#repositories). The command compares the links in [PUBLIC_REPOS](src/lib/projects.ts) with [GitHub’s public repository list](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user). It runs on demand with Node 22.20 or later. It does not use a token, edit the gallery or make requests from a visitor’s browser.

- **No public match** means the URL needs review. Check for a rename, transfer or visibility change before updating it.
- **Archived** links and active projects **outside the gallery** are informational. The gallery is curated.
- Exit codes are `0` when every link matches, `1` for unmatched links and `2` if the check could not finish.

Run the offline tests with `node --test scripts/test-gallery.mjs`.

## City release checks

- Start at `/?perf=1`, enter the city, then open Scene settings to export a local JSON report. No measurements are uploaded. The report covers up to 900 active sample windows. Render times are CPU submission timings from engine start or first input, not display latency. JS heap usage is null where the browser does not expose it. Compare like scenes, settings and orientations.
- Check a midrange Android and iPhone Safari on Eco (target 30 fps) and an integrated-graphics laptop on Adaptive (target 60 fps). Visit the arcade and club, play a film, ride through intersections, rotate and background the device. Repeat five times over ten minutes, comparing frame times, resource counts, sound transitions and memory after returning to the street. Software-rendered browser tests do not establish physical-device performance.
- For the festival, complete delivery, select a policy and observe 60 seconds of simulation. Verify the report distinguishes measured outcomes from forecasts, survives reload and grants the pennant only once.

## City assets

Vehicle models by Tevy (CC0): [City Bicycle](https://tevy.dev/models/city-bicycle), [Muscle Car](https://tevy.dev/models/muscle-car) and [Classic Coupe](https://tevy.dev/models/classic-coupe). Local LOD1 meshes have adjusted materials and wheel animation. Embedded KTX2 maps were removed and the bicycle base color converted to PNG. DM Sans is served locally with its license in `public/fonts`. These licenses do not cover the portfolio’s own work, demos, brands, photographs or videos.

The Social Club hosts web versions of nine supplied WarpFusion films and stills taken from those films. Instagram and music video entries link to the original platforms. The Skate cabinet has a separate timing challenge and a repository link, not commercial game files.

## Maintaining the site

- Edit the six project stories in `src/lib/featured.ts` and their 16:10 images in `public/work`. The game has a matching sequence of targets in `src/lib/orbit.ts`.
- Update the searchable repository list and business case studies in `src/lib/projects.ts`. Keep private repositories out of the index.
- Career and education live in `src/components/Career.tsx`. Update `scripts/generate-resume.py` alongside it. Run `python scripts/generate-resume.py` with ReportLab 4 to regenerate the one-page PDF.
- Contact and canonical URL constants live in `src/lib/site.ts`.
- The 1200×630 classic share cards use the rendered badge and typography. With the local `/portfolio` open in Playwright CLI, run `playwright-cli run-code --filename=scripts/share-cards.js` from the project root. Keep the image suffix in that script and `src/lib/site.ts` in sync when refreshing the artwork.
- The badge geometry, printing and scroll behavior live in `src/components/badge`. The front and back images in `public/badge` are static renders of the two faces. If the profile changes, also regenerate `hoo.svg` and the rear image, then verify the code in a mobile screenshot.
- The optional game’s Earth rendering and cleanup are in `src/components/globe`. The texture maps are local conversions of the night and relief maps used in [ToxinMap](https://github.com/christianortel/toxinmap/tree/main/public/textures). City arcs are illustrative.
- Geist, Geist Mono and Newsreader are self-hosted. Font licenses are in `public/fonts/OFL.txt` and `public/fonts/newsreader-LICENSE.txt`.
- The canvas in `src/components/fx/SignalField.tsx` draws the responsive data waves behind the lanyard. Motion pauses offscreen, during Orbit Run and when the visitor pauses the scene.
- Do not edit the generated `src/routeTree.gen.ts` by hand.
