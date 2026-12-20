# Christian Ortel | Portfolio

Personal portfolio for [christianortel.com](https://christianortel.com), built with React 19, TanStack Start, TypeScript, Vite, Tailwind and Three.js. The production target is a Cloudflare Worker via Nitro.

## Running locally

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

## Interaction

The server-rendered homepage shows Christian’s photo badge immediately. Scroll to flip the Three.js lanyard over and reveal a QR code for his HOO.be profile. The badge also responds to horizontal drags. The Flip badge and Show photo controls work with a keyboard, when motion is paused and without WebGL 2. Select the reverse to open the profile. The site respects reduced motion.

Orbit Run is an optional timing game. Start the orbit and use Space, the capture button or a tap on the playfield to collect a signal as the satellite crosses the blue arc. Escape closes a project or game. Ctrl+K or Cmd+K opens quick links.

The routes are `/`, `/projects`, `/resume`, `/about` and `/contact`. All five have individual titles, descriptions and social previews. The PDF remains available at `/christian-ortel-resume.pdf`.

## Maintaining the site

- Edit the six project stories in `src/lib/featured.ts` and their 16:10 images in `public/work`. The game has a matching sequence of targets in `src/lib/orbit.ts`.
- Update the searchable repository list and business case studies in `src/lib/projects.ts`. Keep private repositories out of the index.
- Career and education live in `src/components/Career.tsx`. Update `scripts/generate-resume.py` alongside it. Run `python scripts/generate-resume.py` with ReportLab 4 to regenerate the one-page PDF.
- Contact and canonical URL constants live in `src/lib/site.ts`.
- The badge geometry, printing and scroll behavior live in `src/components/badge`. The front and back images in `public/badge` are static renders of the two faces. If the profile changes, also regenerate `hoo.svg` and the rear image, then verify the code in a mobile screenshot.
- The optional game’s Earth rendering and cleanup are in `src/components/globe`. The texture maps are local conversions of the night and relief maps used in [ToxinMap](https://github.com/christianortel/toxinmap/tree/main/public/textures). City arcs are illustrative.
- Geist and Geist Mono are self-hosted. See `public/fonts/OFL.txt` for the font license.
- Do not edit the generated `src/routeTree.gen.ts` by hand.
