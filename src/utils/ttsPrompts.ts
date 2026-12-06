import type { LangMode, TtsLangScope } from '../types';

export const SCOPE_LABELS: Record<TtsLangScope, string> = {
  fa: 'فارسی',
  ku: 'کوردی',
  both: 'دوزبانه',
};

export const AUDIO_SCOPES: TtsLangScope[] = ['fa', 'ku', 'both'];

export const ALL_CLIP_KEYS_SUFFIXES: Record<TtsLangScope, string> = {
  fa: '',
  ku: '__ku',
  both: '__both',
};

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
