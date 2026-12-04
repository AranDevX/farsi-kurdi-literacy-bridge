import type { LangMode, StudioItem, TtsLangScope, TtsVoiceName } from '../types';

export interface TtsRequestPayload {
  text: string;
  style: string;
  voiceName: TtsVoiceName;
}

export const VOICE_OPTIONS: {
  id: TtsVoiceName;
  labelFa: string;
  labelKu: string;
  persona: string;
}[] = [
  {
    id: 'Kore',
    labelFa: 'خانم معلم مهربان (Kore - پیشنهادی)',
    labelKu: 'خاتوو مامۆستای میهرەبان (Kore)',
    persona:
      'Warm, gentle, affectionate female first-grade teacher speaking clearly and slowly to a 6-year-old child with cheerful warmth.',
  },
  {
    id: 'Zephyr',
    labelFa: 'خانم راوی آرام و لطیف (Zephyr)',
    labelKu: 'خاتوو چیرۆکبێژی هێمن (Zephyr)',
    persona:
      'Soft, soothing, crystal-clear female children storybook narrator speaking calmly and lovingly.',
  },
  {
    id: 'Charon',
    labelFa: 'آقا معلم مهربان (Charon)',
    labelKu: 'کاک مامۆستای میهرەبان (Charon)',
    persona:
      'Kind, calm, encouraging male elementary school teacher speaking clearly and steadily for young children.',
  },
  {
    id: 'Puck',
    labelFa: 'راوی شاد و پرانرژی (Puck)',
    labelKu: 'چیرۆکبێژی شاد و بەجۆش (Puck)',
    persona:
      'Playful, expressive, joyful children storybook narrator with lively intonation suitable for first-graders.',
  },
  {
    id: 'Fenrir',
    labelFa: 'قصه‌گوی گرم و صمیمی (Fenrir)',
    labelKu: 'چیرۆکبێژی گەرم و دۆستانە (Fenrir)',
    persona:
      'Warm, friendly, grandfatherly storyteller voice with gentle cadence and clear enunciation for kids.',
  },
];

export function isPureConsonantClip(key: string): boolean {
  return key.startsWith('cons_');
}

export function getScopedAudioKey(baseKey: string, scope: TtsLangScope): string {
  if (scope === 'ku') return `${baseKey}__ku`;
  if (scope === 'both') return `${baseKey}__both`;
  return baseKey;
}

export function resolveAudioClip(
  audioMap: Record<string, string>,
  baseKey: string,
  lang: LangMode
): string | undefined {
  if (!baseKey) return undefined;
  if (lang === 'ku') {
    return audioMap[`${baseKey}__ku`] || audioMap[`${baseKey}__both`] || audioMap[baseKey];
  }
  if (lang === 'both') {
    return audioMap[`${baseKey}__both`] || audioMap[baseKey] || audioMap[`${baseKey}__ku`];
  }
  return audioMap[baseKey] || audioMap[`${baseKey}__both`] || audioMap[`${baseKey}__ku`];
}

function stripNonSpokenSymbols(text: string, isKurdish: boolean): string {
  return text
    .replace(/[❌✅💧👨✨🎉⭐🪄🦌🫐🏠🌰🐴🧺🧑🎠📯✋🤝💇💨👩☁️🍎🍞🌧️👈🔵🍏🇮🇷🟡👇🍲🔥🦁🐐]/g, '')
    .replace(/⟶/g, isKurdish ? ' دەبێتە ' : ' می‌شود ')
    .replace(/\+/g, isKurdish ? ' لەگەڵ ' : ' با ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildTtsPayload(
  item: StudioItem,
  voiceName: TtsVoiceName,
  scope: TtsLangScope
): TtsRequestPayload {
  const voiceMeta = VOICE_OPTIONS.find((v) => v.id === voiceName) ?? VOICE_OPTIONS[0];
  const faClean = stripNonSpokenSymbols(item.faScript || item.script, false);
  const kuClean = item.kuScript ? stripNonSpokenSymbols(item.kuScript, true) : '';

  let finalText = faClean;
  let langDirective = 'Speak in clear, natural standard Iranian Persian (Farsi).';

  if (scope === 'ku' && kuClean) {
    finalText = kuClean;
    langDirective =
      'Speak ONLY in clear, natural Central Kurdish (Sorani Kurdish, کوردیی سۆرانی) with authentic Kurdish pronunciation of letters like ڕ، ڵ، ۆ، ێ، ە، پ، چ، ژ، گ.';
  } else if (scope === 'both' && kuClean) {
    finalText = `${faClean}\n...\n${kuClean}`;
    langDirective =
      'Bilingual reading: Read the first part clearly in standard Iranian Persian (Farsi), pause briefly for one second, then read the second part clearly in natural Central Kurdish (Sorani Kurdish).';
  }

  let clipDirective = '';
  if (item.key === 'table_intro') {
    clipDirective =
      'Speak gently and slowly like explaining a colorful picture chart to 6-year-old first-grade students on their first week of school.';
  } else if (item.key.startsWith('comb_')) {
    clipDirective =
      'Pause briefly between the first letter sound, the second letter sound, and the blended syllable so a first-grade student can follow the metal pointer.';
  } else if (item.key.startsWith('vow_')) {
    clipDirective = 'Pronounce the vowel sound clearly, smoothly, and slightly elongated.';
  } else if (item.key.startsWith('cons_')) {
    clipDirective =
      'Pronounce ONLY the very short unvoweled consonant sound without adding an "eh" vowel after it.';
  }

  return {
    text: finalText,
    style: `${voiceMeta.persona} ${langDirective} ${clipDirective}`.trim(),
    voiceName,
  };
}
