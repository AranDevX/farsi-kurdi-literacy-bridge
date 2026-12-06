# کتاب تعاملی ترکیبات فارسی اول ابتدایی

Interactive bilingual (Persian + Sorani Kurdish) first-grade phonics book for teaching
syllable blending («ترکیبات»), with a synchronized animated metal pointer and a complete
pre-generated teacher-voice library. Designed to be shared with students inside Iran's
**Shad** messenger.

**Live demo (audio already included):** https://arandevx.github.io/farsi-kurdi-literacy-bridge/

## Highlights

- **Every text already has audio.** All 460 items — the table intro, 19 story scenes,
  6 red vowels, 31 black consonants, 372 two-way combinations and 31 textbook words —
  ship with **Persian, Kurdish and bilingual** clips (1,380 MP3 files, ~22 MB total).
  No API key is needed at runtime, so the static GitHub Pages demo is fully voiced.
- 13 guided pages: welcome, colour rules, letter picker, three story theatres, auto table
  demo, two combination tables, "find it" game, pointer builder, card workspace, workbook
  and certificate.
- Bilingual Persian / Kurdish UI with a bilingual / Persian / Kurdish language switch.
- Synchronized metal pointer that walks through each combination while the matching audio
  clip plays.
- Teacher audio studio: listen to every bundled clip, override any clip by live microphone
  recording or MP3 upload, back up / restore those recordings, and export a standalone file.
- Offline export: produces a single `ketab-tarkibat-shad.html` with every audio clip,
  Tailwind CSS and the Vazirmatn font embedded, so it works with **no internet at all**.

## Tech stack

- React 19 + Vite 8 + Tailwind CSS 4 (RTL)
- Express 4 (development / static production server only — no TTS backend, no API key)
- TypeScript 7
- Audio generated offline with [edge-tts](https://github.com/rany2/edge-tts)
  (`fa-IR-DilaraNeural`) and the local MMS VITS model
  [`razhan/mms-tts-ckb`](https://huggingface.co/razhan/mms-tts-ckb).

## Run locally

**Prerequisites:** Node.js 20.11+ (Node 24 recommended) and npm.

```bash
npm install --no-audit --no-fund
npm run dev
```

The app runs at http://localhost:3000.

No `.env` file and no API key are required.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start Express + Vite in development. |
| `npm start` | Start the server (same as dev, via `tsx`). |
| `npm run build` | Build the static app into `dist/`. |
| `npm run preview` | Preview the production build. |
| `npm run lint` | Type-check with `tsc --noEmit`. |
| `npm test` | Run the curriculum / audio-catalog unit tests. |
| `npm run audio:build` | Build `scripts/audio-items.json` from the curriculum. |
| `npm run audio:generate` | Generate every missing MP3 (resumable, no API key). |

## Regenerating the voice library

Audio is committed to `public/audio/` so the static site works for students. To rebuild it:

```bash
python -m pip install -r scripts/requirements-audio.txt
# On Windows, install the CPU build of PyTorch first:
python -m pip install torch --index-url https://download.pytorch.org/whl/cpu

npm run audio:build
npm run audio:generate
# only a subset, e.g. all combo clips:
python scripts/generate_audio.py --only comb_ --force
```

`scripts/generate_audio.py` writes `src/data/audioManifest.ts`, which the app imports to
stream the bundled files. It is resumable, so an interrupted run can simply be restarted.

## Sharing with students (Shad)

1. Open the app and click the teacher audio-studio button.
2. Optionally replace any bundled clip with your own recording or MP3 upload.
3. Click **Export for Shad** — this downloads `ketab-tarkibat-shad.html` with all audio,
   Tailwind and the font embedded.
4. Share that single file in Shad, or upload it to any static host.

Because each clip is fetched and inlined as base64 during export, the resulting file is
large (roughly the size of the audio library); this is expected for a fully offline book.

## Deploy to GitHub Pages

This repository includes `.github/workflows/deploy.yml`. After the first push to `main`:

1. Open **Settings → Pages** in the GitHub repository.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. The next push (or a manual run of the workflow) publishes the app to
   `https://<username>.github.io/<repo>/`.

Because `vite.config.ts` uses `base: './'`, the build works from a project subpath.

## Project layout

```
server.ts                     Express dev/static server (no API)
src/App.tsx                   Page router, pointer choreography, progress
src/pages/Pages1To6.tsx       Pages 1–6
src/pages/Pages7To13.tsx      Pages 7–13 (tables, games, card workspace, workbook)
src/data/curriculum.ts        Vowels, consonants, stories, parent guides
src/data/audioManifest.ts     Auto-generated key → MP3 manifest
src/components/              Audio studio, certificate, pointer, visuals
src/utils/audioStorage.ts     Bundled audio + teacher overrides (localStorage/IndexedDB)
src/utils/studioItems.ts      Single source of truth for every spoken item
scripts/                      Offline audio generation pipeline
public/audio/                 Pre-generated fa / ku / both MP3 clips
public/assets/aistudio/       Standalone export template + inlined CSS/font
```

## License

MIT — see [LICENSE](LICENSE).
