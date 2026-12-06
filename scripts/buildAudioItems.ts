/**
 * Emits every spoken item (with its Persian and Kurdish text) to a JSON file
 * that `scripts/generate_audio.py` turns into MP3 files.
 *
 * Usage:
 *   npx tsx scripts/buildAudioItems.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STUDIO_TABS, getStudioItemsByTab } from '../src/utils/studioItems';
import { getSpokenText } from '../src/utils/ttsText';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const items = STUDIO_TABS.flatMap((tab) =>
  getStudioItemsByTab(tab).map((item) => ({
    key: item.key,
    tab,
    title: item.title,
    fa: getSpokenText(item, 'fa'),
    ku: getSpokenText(item, 'ku'),
  }))
);

const seen = new Set<string>();
for (const item of items) {
  if (seen.has(item.key)) {
    throw new Error(`Duplicate studio key: ${item.key}`);
  }
  seen.add(item.key);
}

const outPath = path.join(__dirname, 'audio-items.json');
fs.writeFileSync(
  outPath,
  JSON.stringify({ generatedAt: new Date().toISOString(), count: items.length, items }, null, 2),
  'utf8'
);

console.log(`Wrote ${items.length} items to ${outPath}`);
