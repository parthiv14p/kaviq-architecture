# Architecture studio website: one house, one board

A pencil drawing of a house is built as you scroll. Then the camera rises, the roof comes off, and the same house becomes every sheet an architect presents: site plan, floor plans, exploded view, four elevations, section and rooms. At the end all of it flies together into one A1 board.

Moving the mouse over the opening drawing shows the finished house inside it. When the house is built, its first day passes: morning, midday, dusk. "Play the film" runs the whole story by itself, for meetings and screen recordings. At the end of the page the visitor can move the sun.

## Run it

On Windows, double-click `start-windows.bat`. It installs, builds and opens http://localhost:3210.

If the page shows only still pictures, the computer has animation effects switched off. Use the "Turn on motion" button on the page, or open http://localhost:3210/?motion=on.

Or by hand:

```bash
npm install
cp .env.example .env.local
npm run dev          # http://localhost:3000
npm run build && npm start
npm run preview      # stand-alone copy in preview/dist (serve it, do not open it as a file)
```

## Where things are

| To change | Open |
|---|---|
| The featured house: its words, rooms, measurements, materials, stages | `lib/house.ts` |
| Studio details, services, sample projects | `lib/content.ts` |
| The order and timing of the story | `lib/story.ts` |
| The player that turns scroll into film | `lib/film.ts`, `components/Stage.tsx` |
| Time of day at the end of the page | `components/DayDial.tsx`, `lib/daylight.ts` |
| Play the film | `play` in `components/Shell.tsx` |
| Things that tilt towards the mouse | `components/tilt.ts` |
| Notes drawn over the film | `components/Marks.tsx` |
| Floor plans, massing, construction detail | `components/Drawings.tsx`, `lib/plan.json` |
| The A1 board | `components/Board.tsx` (also at `/board`, ready to print) |
| Other home page sections | `components/House.tsx`, `Gallery.tsx`, `Stages.tsx`, `Home.tsx` |
| Colours, type sizes, the one easing curve | `app/globals.css` |
| Smooth scrolling and page transitions | `components/Shell.tsx` |

`lib/story.ts` holds one GSAP timeline and one list, `SCENES`. Each chapter of the page (`data-chapter`) moves the timeline by one unit. A new scene is uncovered by the line that crosses the screen, or entered by flying through an opening in the last one.

## Present another building

1. Render the shots listed at the top of `lib/film.ts`, landscape and upright, and put them in `public/film/wide` and `public/film/tall` as `shot-00.webp`, `shot-01.webp` and so on. The `render/` folder has the Blender scripts that made these ones.
2. Set the number of frames for each shot in `SHOTS`.
3. Replace `lib/plan.json` (exact plans cut from the model, in metres) and the words and rooms in `lib/house.ts`.
4. `-motion.webp` sheets and `motion.json` tell the player where every pixel moves between two frames, so a few frames look like a continuous camera. Without them the player cross-fades.
5. `-depth.webp` maps and `depth.json` come from the model too. They let a still picture answer to the mouse and let mist, water and the large name sit at their true distance.
6. `public/film/4k` holds 3840 by 2160 versions of the pictures the story rests on. The player loads one only when the film stands still, on screens wide enough to show it. List them in `FINE` in `lib/film.ts`.

The shader is split into small programs (`FRAG` in `lib/film.ts`), one for each kind of picture. Keep it that way: Windows compiles one large shader for up to 40 seconds and freezes the page, the small ones take well under a second.

On weaker graphics the player draws fewer pixels to stay smooth. Add `?full` to the address to keep every pixel, for example on a large presentation screen.

The buildings are computer-made and imagined. Credits for the openly licensed furniture and trees inside them are on `/privacy#credits`. Keep that section while you use these images.

## Images

Each project needs, in `public/img/`, as `.webp` 1600 px wide with an 800 px copy named `-s`:

- `slug-hero` and `slug-hero-ink`: photograph and line drawing **from the same viewpoint**. This match is what makes the cut work.
- `slug-alt` (portrait), `slug-plan`, `slug-sec`

## Enquiries

The form is checked in the browser and again on the server, saved to Supabase, then emailed. Until the keys exist it tells visitors plainly that nothing was sent.

1. Run `supabase/migrations/0001_enquiries.sql` in the Supabase SQL editor.
2. Fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Keep the second one on the server.
3. For email, add `RESEND_API_KEY`, `ENQUIRY_FROM` and `ENQUIRY_TO`.

## Before launch

- Replace everything in [brackets] in `lib/content.ts`.
- Remove services the studio does not offer.
- Replace the four sample projects. They are imagined buildings, made for this site.
- Add real figures to `figures`, or leave the list empty and the section stays hidden.
- Edit the four stages in `lib/house.ts` so they match how the studio really works.
- Have the privacy policy reviewed.

## Not built yet

Admin dashboard, `/projects` archive with filters, separate Studio and Services pages, journal, map, analytics.
