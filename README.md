# Zhu (Leo) Zhi · Portfolio

React 19, TypeScript, React Router and Vite. This directory is the root of [Stealth-Portfolio](https://github.com/leo-Zhizhu/Stealth-Portfolio). The website builds independently of the local map generator.

## Publish an update

[ez4hal.com](https://ez4hal.com) runs on Cloudflare Workers Static Assets. The production Worker is `stealth-portfolio`. Cloudflare builds the repository root on pushes to `main`. The connected build runs `npm run check` (lint, unit tests, TypeScript and the Vite build) and deploys with `npx wrangler deploy`.

1. Run `npm run check` locally. Use `npm run test:e2e` for the local Worker and Chrome tests, including simulated messages.
2. Push your reviewed commit to `main`. Check **Workers & Pages → stealth-portfolio → Deployments** for the new version.
3. Run `npm run test:live` to open every route on the production domain at phone and desktop widths. This sends no messages.
4. To recover a release, roll back in **Deployments**, then revert the offending Git commit so the next build keeps the correction. For a manual release from an authenticated checkout, `npm run deploy` runs the checks and publishes directly. Avoid running it during a Git build.

The source images stay in their original folders. Both dev and production builds run [scripts/previews.mjs](scripts/previews.mjs) to generate lighter WebP copies in the ignored `src/assets/previews/` folder. Edit the originals and restart the dev command when changing these files. Fingerprinted assets use a one-year immutable browser cache. The HTML revalidates. No R2 bucket is required.

## Run locally

Use Node 22.19 and npm 10, the versions used to validate this checkout.

```sh
npm ci                 # First checkout, or after the lockfile changes
npm run dev            # Vite prints the local URL and reloads edits
npm run lint           # ESLint
npm run build          # TypeScript check and production output in dist/
npm run preview        # Serve the latest build locally
```

From the parent workspace, `./dev --open` starts the same app at [127.0.0.1:5173](http://127.0.0.1:5173/) and opens the browser. Leave it running while editing. Use Ctrl+C in its terminal to stop it. The parent shortcuts are local to this workspace.

For messages, follow the [Gmail setup and testing guide](MESSAGES.md). Run `npm run build && npm run preview:worker` to try [the local mail simulator](http://127.0.0.1:8787/dashboard#message). Plain Vite serves the interface and the email app fallback.

## Directory guide

```text
Portfolio/
├── index.html                     Browser entry, title and favicon
├── package.json, package-lock.json npm scripts and locked dependencies
├── vite.config.ts, tsconfig*.json  Build and TypeScript settings
├── worker/index.ts                 Message validation, Turnstile and email delivery
├── wrangler.jsonc                  Worker bindings and static asset routing
├── tests/                          Worker tests and browser checks
├── eslint.config.js                Code checks
├── public/
│   ├── favicon.png
│   └── fabric-kit-LICENSE.txt      Globe attribution, included in production
├── experiments/                    Prior particle demos, excluded from dist
├── src/
│   ├── main.tsx                    Mount React and BrowserRouter
│   ├── App.tsx                     Application routes
│   ├── index.css, vite-env.d.ts    Global styles and asset types
│   ├── components/
│   │   └── Layout/                 Shared layout, Back arrow and scroll management
│   ├── data/
│   │   ├── routes.ts               Page paths and project IDs shared with the Worker
│   │   ├── projects.ts             Carousel order, copy, tags, art and URLs
│   │   ├── music.ts                Track order, artists, artwork and listening links
│   │   └── competitions.ts         Dial order, locations, summaries and links
│   ├── assets/
│   │   ├── citymaps/               WebP backgrounds and Sunlight City 3D map
│   │   ├── background/             Media and experience banners
│   │   ├── competition/            Competition imagery
│   │   ├── education/              School emblems
│   │   ├── music/                  Wall screenshot, CD tray and WebP covers
│   │   ├── projects/               Project previews
│   │   └── resume.pdf              Preview and download source
│   └── pages/
│       ├── Dashboard/
│       │   └── sections/
│       │       ├── Hero/           Bio, quotes, tech tags and interactive ASCII sharks
│       │       ├── BentoGrid/      Card order and breakpoints
│       │       ├── ResumeCard/
│       │       ├── EducationCard/
│       │       ├── MediaCard/
│       │       ├── ExperienceCard/
│       │       ├── FeaturedProject/
│       │       ├── CompetitionCard/
│       │       ├── MusicCard/      Music link in the last row
│       │       └── MessageCard/    Dictation, particle wave and send controls
│       ├── Music/                  CD wall, arrangements, jewel case and detail view
│       ├── Education/              School entries and coursework
│       ├── Competitions/           Event details and globe view switch
│       │   └── globe/              Layout, input, animation, renderer and world data
│       ├── About/                  Bio and contact shortcuts
│       ├── NotFound/               Animated 404 and its canvas growth algorithm
│       └── Projects/
│           ├── Projects.tsx        Project ID to component mapping
│           ├── loadProject.ts      Lazy case studies and dashboard preloading
│           ├── Projects.css        Shared detail page styles
│           ├── CaseStudy.tsx, .css Shared case study header and section navigation
│           ├── BEVPerception/      Interactive orchard, model diagrams and upload simulation
│           ├── ExplainingMarkets/  Final Q4 scores, forecast examples, GEPA and operations
│           ├── LangAlpha/          Interactive agent architecture and sample research data
│           └── SunlightCity/       Case study, inline graphs and interactive capacity model
├── dist/                           Generated by npm run build, ignored
└── node_modules/                   Installed dependencies, ignored
```

## Common changes

- **Bio, media links and experience** live in the corresponding component in `src/pages/Dashboard/sections/`. The résumé preview and download both use `src/assets/resume.pdf`.
- **New project** — add a preview to `src/assets/projects/`, add a record to `src/data/projects.ts`, create a detail component in `src/pages/Projects/`, then register the same ID in `src/data/routes.ts` and `src/pages/Projects/loadProject.ts`. Export the study as the default component. Its URL should be `/projects/<id>`. The featured carousel is at `/dashboard#projects`.
- **New competition** — add one record to `src/data/competitions.ts` in dial order. Use a unique ID, a two-letter country code, decimal degrees (west and south are negative), and a date ending in the four-digit year. Repeat visits automatically show the year on the dial. The `frc` helper takes a Blue Alliance event key and adds the event and team links. The initial view is set by `openingEvent` in `Competitions.tsx`.
- **New page** — add the page folder, declare its path in `src/data/routes.ts` and use that path in `App.tsx`. The shared layout provides a Back arrow and restores the scroll position on return.
- **New background** — export a WebP copy of the map in `src/assets/citymaps/`. Reference it from the page CSS with a relative URL, or import it in `data/projects.ts` for a carousel card. Vite fingerprints imported assets and excludes unused alternatives. Use `public/` for files that require a fixed URL. Everything there is copied into the build.
- **Validation** — run lint and build, then use preview. Check a direct reload of `/projects/sunlightcity`, the résumé, education and competitions links, the swimming sharks, and the carousel at phone and desktop widths. In the Sunlight City capacity chart, check that the 54-worker, 9-shard preset shows 11m 09s at full capacity and 14m 34s under both stresses.

### LangAlpha

At [the LangAlpha page](http://127.0.0.1:5173/projects/langalpha), change the minimum drop from 3% to 4%. The result should change from 2 of 5 gaps to 1 of 3. Check the new count in the browser replay and try both cursor modes. The figures use synthetic data. The tests and implementation links point to the [reviewed revision](https://github.com/ginlix-ai/LangAlpha/tree/9bb6734b659f358c98d8f384d0e8726fa1a2a0ff).

The [official homepage](https://langalpha.ai/) restricts embedding. The project window scrolls through a local capture of its first two sections. Its address links to the live site. The dashboard uses the [official preview image](https://langalpha.ai/og-default.png). The original SVG diagrams take visual cues from [thesonia33’s CoreSpeed design](https://www.xiaohongshu.com/discovery/item/696d9d79000000000a03fb84).

### BEV Perception Pipeline

Open the [Bonsai Robotics case study](http://127.0.0.1:5173/projects/bev-perception) from the first carousel card. The dashboard uses the [official orchard image](https://bonsairobotics.ai/assets/images/technology/world-model.webp) from [Bonsai Robotics](https://bonsairobotics.ai/). The orchard and diagrams use synthetic examples. The page links to the public Lift, Splat, Shoot, TIPSv2 and OccFeat references.

Select the person icon to pause at the crossing. Compare all three layers, drag the view, try the overhead camera and check the expanded view. Reduced motion starts paused. Browsers without WebGL 2 can switch between the stills in `BEVPerception/stills/`, captured from the same scene. In the query example, both scores should agree for every combination. In the upload diagram, taking the link offline should leave B and C waiting for a retry.

### Explaining Markets

Open [Explaining Markets](http://127.0.0.1:5173/projects/explaining-markets) from the second carousel card or the Chicago competition. The page shares the case study header and the interactive diagrams in `LangAlpha/Trace.tsx`. The dashboard starts loading the detail code on hover, focus or press. The page requires no external data requests.

The scores in `ExplainingMarkets/results.ts` follow the [final Q4 2026 contest standings](https://explainingmarkets.ai/leaderboard?period=2026Q4-CONTEST) in rank order. Use the common sample and retain the published order for ties. The sales example and specialist forecasts are illustrative. The other figures summarize the project’s recorded tests and incidents. For maintainers with access to the [private project](https://github.com/leo-Zhizhu/Optiver-Explaining-Market/tree/b55ab7547975cff32e969e4d9005322cb584f8a1), the references are in `docs/`.

| Figure | Source under `docs/` |
|---|---|
| Live delivery and region timing | `live-event-workflow.md`, `reports/benchmark-report.md` |
| Preview comparison | `reports/company-memory/2026-11-25-date-stratified-preview-q4.md` |
| GEPA and the 168-event comparison | `gepa/technical-guide.md`, `gepa/research-retrospective.md` |
| Test scenarios and delivery startup | `rehearsal/campaigns.md`, `reports/rehearsal-hardening-2026-11-01.md` |
| Capacity, Twilio and dispatch | `incident-fixes/` reports dated Oct 23, Oct 30 and Nov 7 |

For a quick check, select Tower and Renaissance and confirm ranks 113 and 122 with scores 0.083 and 0.078. Change expected sales to $102m and check that the example percentile rises to 0.80. Compare a failed fetch with a lost reply. In GEPA, Cash edit should move from −0.0150 to +0.0468. The rehearsal’s bad signature should yield zero model calls. Check the step controls with a keyboard and the charts at phone width.

The dashboard artwork in `src/assets/projects/explaining-markets.webp` is an original illustration generated with the built-in image tool. Its prompt was “Wide editorial screen print for a finance portfolio thumbnail. Chicago’s lakefront skyline merges into a sequence of orange stock candlesticks. Twin spires of Willis Tower, warm cream sun, deep ink navy, misty blue and vermilion, crisp architectural linework, subtle halftone grain. Bold silhouettes, focal details in the upper middle, reflections in the lower third. Full bleed landscape 3:2, no text or logos.”

### Music

The [Music card](http://127.0.0.1:5173/dashboard#music) opens the [CD wall](http://127.0.0.1:5173/music). Drag, scroll or use the arrow keys to browse. Select a case to see its credits and listening link. Drag to turn it over, click to open the lid and press Escape to return. The counter opens the full track list. Check all four arrangements and try a direct visit to [track 24](http://127.0.0.1:5173/music?track=24).

Append tracks to `src/data/music.ts` to keep existing track numbers stable. Use a unique listening URL and import a square WebP from `src/assets/music/covers/`. Songs on the same release can share an image. For a new dashboard preview, capture the middle of the Skewed view without the controls and save it as `src/assets/music/wall.webp`.

The arrangements and hinged cases take inspiration from [Charlex’s CD wall video](https://www.xiaohongshu.com/explore/6b0fca2e00000000340118f2). The cases use CSS perspective and a local SVG tray. The music page loads separately, warms nearby covers on card hover, focus or press, and requests more artwork as cases approach the viewport. The links open on the original services.

Cover art comes from the corresponding releases on Apple Music, including [安和桥北](https://music.apple.com/us/album/6804929506), [心房](https://music.apple.com/tw/album/1872449324) and [Pureness](https://music.apple.com/jp/album/675919233). The cover for 荒唐谣 comes from the [official release thumbnail](https://www.youtube.com/watch?v=Ka3r9EY4SLI). The English adaptation of 我用什么把你留住 uses a screenshot of the [Bilibili video cover](https://www.bilibili.com/video/BV1oCdcBME3g/).

### Messages

The message card takes inspiration from [Koee_Design’s voice input study](https://www.xiaohongshu.com/discovery/item/6b079eca000000001f0170a1). Choose the microphone, confirm the dictation language, and tap the bottom-left control during capture to switch between glowing dots and ASCII. The stop button returns to the editable draft. The card opens in a dialog on narrow screens to preserve the dashboard height.

### Other visual credits

The [404 page](http://127.0.0.1:5173/404) draws inspiration from ha0__nn’s *Microorganism Spreading Experiment* in [this clip](https://www.xiaohongshu.com/explore/6a9d5efd00000000120024c6). Canvas draws the trails and moving tips separately. Replay grows a new variation. Reduced motion shows the finished number immediately.

Vite shows the same missing-page design with its development fallback. For HTTP status checks, build and run `npm run preview:worker`. The Worker serves the React shell with status 200 for known routes and 404 for unknown browser links, including unknown project IDs.

The hero takes visual inspiration from [ASCII Sharks](https://github.com/stackedlol/ascii-sharks). Its local canvas responds to hover and taps, pauses off screen and shows a still scene for reduced motion.

The competition globe adapts [Aditya Sur’s Fabric Kit Globe](https://fabrickit.org/docs/globe) under the [MIT license](public/fabric-kit-LICENSE.txt). The local `world.json` contains the ISO codes and run-length encoded grid from the [component registry](https://fabrickit.org/r/globe.json), based on [Natural Earth countries at 1:50m](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/). City pins use the event coordinates separately. To check the page, try both views, switch between the two Shanghai events, and test arrow keys, dragging, scrolling and reduced motion.

A static host needs a fallback to `index.html` for browser navigation to React routes. Serve real files such as the résumé directly. For public use of the map backgrounds, include a legible [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) credit near the maps. See the [OSMF attribution guidelines](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines).
