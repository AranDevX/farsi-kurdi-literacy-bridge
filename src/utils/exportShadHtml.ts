import type { PointerSplitPoints } from '../types';

async function fetchText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * The bundled clips are served as MP3 files (fast, cacheable). A standalone
 * Shad file cannot fetch those URLs offline, so every file is downloaded and
 * converted to a base64 data URL before being written into the HTML.
 */
async function toDataUrl(src: string): Promise<string | null> {
  if (src.startsWith('data:')) return src;
  try {
    const res = await fetch(src);
    if (!res.ok) return null;
    return await blobToDataUrl(await res.blob());
  } catch {
    return null;
  }
}

async function embedAllClips(
  audioMap: Record<string, string>,
  onProgress?: (done: number, total: number) => void
): Promise<Record<string, string>> {
  const entries = Object.entries(audioMap);
  const out: Record<string, string> = {};
  let done = 0;
  let cursor = 0;
  const concurrency = 6;

  async function worker() {
    while (cursor < entries.length) {
      const index = cursor++;
      const [key, src] = entries[index];
      const dataUrl = await toDataUrl(src);
      if (dataUrl) out[key] = dataUrl;
      done++;
      if (done % 10 === 0 || done === entries.length) onProgress?.(done, entries.length);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, entries.length) }, worker));
  return out;
}

/**
 * Generates a standalone single-file HTML artifact with all audio clips
 * embedded directly so teachers can share it offline inside Iran's Shad
 * messenger.
 *
 * Tailwind and the Vazirmatn font are inlined too, so the exported file renders
 * correctly with no internet connection at all (it used to depend on the
 * Tailwind CDN and Google Fonts, which broke the layout when opened offline).
 */
export async function exportShadOfflineHtml(
  audioMap: Record<string, string>,
  splitPoints: PointerSplitPoints,
  onProgress?: (done: number, total: number) => void
): Promise<boolean> {
  try {
    const [template, tailwindJs, fontCss] = await Promise.all([
      fetchText('./assets/aistudio/code_artifact_137cdac6.html'),
      fetchText('./assets/aistudio/tailwind-play.js'),
      fetchText('./assets/aistudio/vazirmatn.css'),
    ]);
    if (!template) {
      return false;
    }
    let html = template;

    // Inline Tailwind's Play CDN so utility classes work with no network.
    if (tailwindJs) {
      const safeJs = tailwindJs.replace(/<\/script/gi, '<\\/script');
      html = html.replace(
        /<script src="https:\/\/cdn\.tailwindcss\.com"><\/script>/,
        () => `<script>${safeJs}</script>`
      );
    }

    // Inline the Vazirmatn font and drop the remote Google Fonts requests.
    if (fontCss) {
      html = html
        .replace(/<link rel="preconnect"[^>]*>\s*/g, '')
        .replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>\s*/g, '');
      html = html.replace('</head>', () => `  <style>\n${fontCss}\n  </style>\n</head>`);
    }

    const embedded = await embedAllClips(audioMap, onProgress);

    const replacement = `/*__EMBEDDED_AUDIO_START__*/\n    window.EMBEDDED_AUDIO = ${JSON.stringify(
      embedded
    )};\n    window.HIDE_STUDIO_FOR_STUDENTS = true;\n    window.POINTER_SPLIT_POINTS = ${JSON.stringify(
      splitPoints
    )};\n    /*__EMBEDDED_AUDIO_END__*/`;

    html = html.replace(
      /\/\*__EMBEDDED_AUDIO_START__\*\/[\s\S]*?\/\*__EMBEDDED_AUDIO_END__\*\//,
      () => replacement
    );

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ketab-tarkibat-shad.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  } catch {
    return false;
  }
}
