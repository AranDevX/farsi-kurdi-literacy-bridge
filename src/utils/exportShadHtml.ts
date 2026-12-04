import type { PointerSplitPoints } from '../types';

async function fetchText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  }
}

/**
 * Generates a standalone single-file HTML artifact with all uploaded MP3 audio clips
 * embedded directly so teachers can share it offline inside Iran's Shad messenger.
 *
 * Tailwind and the Vazirmatn font are inlined too, so the exported file renders
 * correctly with no internet connection at all (it used to depend on the Tailwind
 * CDN and Google Fonts, which broke the layout when opened offline).
 */
export async function exportShadOfflineHtml(
  audioMap: Record<string, string>,
  splitPoints: PointerSplitPoints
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

    const replacement = `/*__EMBEDDED_AUDIO_START__*/\n    window.EMBEDDED_AUDIO = ${JSON.stringify(
      audioMap || {}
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
