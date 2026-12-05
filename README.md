# کتاب تعاملی ترکیبات فارسی اول ابتدایی

Interactive bilingual (Persian + Sorani Kurdish) first-grade phonics book for teaching
syllable blending («ترکیبات»), with a synchronized animated metal pointer and an AI
teacher-voice studio. Designed to be shared with students inside Iran's **Shad** messenger.

**Live demo:** https://arandevx.github.io/farsi-kurdi-literacy-bridge/

> The hosted demo is a static app, so the Gemini TTS backend is unavailable there. Use
> **Export for Shad** to produce a single file with audio baked in for students.

## Features

- 13 guided pages: welcome, colour rules, letter picker, three story theatres, auto table
  demo, two combination tables, "find it" game, pointer builder, card workspace, workbook
  and certificate.
- Bilingual Persian / Kurdish UI with a bilingual / Persian / Kurdish language switch.
- Synchronized metal pointer that walks through each combination while the matching audio
  clip plays.
- Teacher audio studio: Gemini TTS, live microphone recording, MP3 upload and batch
  generation.
- Offline export: produces a single `ketab-tarkibat-shad.html` with every audio clip,
  Tailwind CSS and the Vazirmatn font embedded, so it works with **no internet at all**.

## Tech stack

- React 19 + Vite 8 + Tailwind CSS 4 (RTL)
- Express 4 + `@google/genai` (Gemini TTS)
- TypeScript 7

## Run locally

**Prerequisites:** Node.js 20.11+ (Node 24 recommended) and npm.

```bash
npm install
cp .env.example .env.local   # then add your GEMINI_API_KEY
npm run dev
```

The app runs at http://localhost:3000.

### Environment

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Enables Gemini text-to-speech in the audio studio. Without it the app still works; use direct recording or MP3 upload. |
| `PORT` | Server port (default `3000`). |
| `NODE_ENV` | Set to `production` to serve the built `dist/` folder. |

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start Express + Vite in development. |
| `npm start` | Start the server (same as dev, via `tsx`). |
| `npm run build` | Build the static app into `dist/`. |
| `npm run preview` | Preview the production build. |
| `npm run lint` | Type-check with `tsc --noEmit`. |
| `npm test` | Run the curriculum / TTS / quota unit tests. |

## Sharing with students (Shad)

1. Open the app, go to the audio studio, and generate or record the voice clips.
2. Click **Export for Shad** — this downloads `ketab-tarkibat-shad.html` with the audio,
   Tailwind and font embedded.
3. Share that single file in Shad, or upload it to any static host.

> **Note:** a static host (GitHub Pages included) can serve the app, but it cannot run the
> `/api/tts` backend. For students, use the exported single-file HTML, which needs no server.

## Deploy to GitHub Pages

This repository includes `.github/workflows/deploy.yml`. After the first push to `main`:

1. Open **Settings → Pages** in the GitHub repository.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. The next push (or a manual run of the workflow) publishes the app to
   `https://<username>.github.io/<repo>/`.

Because `vite.config.ts` uses `base: './'`, the build works from a project subpath.

## Project layout

```
server.ts                     Express server + Gemini TTS API
src/App.tsx                   Page router, pointer choreography, progress
src/pages/Pages1To6.tsx       Pages 1–6
src/pages/Pages7To12.tsx      Pages 7–12 (tables, games, card workspace)
src/data/curriculum.ts        Vowels, consonants, stories, parent guides
src/components/               Audio studio, certificate, pointer, visuals
src/utils/                    Audio storage, TTS prompts, quota parsing, export
public/assets/aistudio/       Standalone export template + inlined CSS/font
```

## License

Add your preferred license before publishing publicly.
