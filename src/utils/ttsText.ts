import type { StudioItem, TtsLangScope } from '../types';

/**
 * Removes emoji / decorative symbols that text-to-speech engines would
 * otherwise read aloud as "smiley face" or skip with an awkward pause.
 */
export function stripNonSpokenSymbols(text: string, isKurdish: boolean): string {
  return text
    .replace(
      /[❌✅💧👨✨🎉⭐🪄🦌🫐🏠🌰🐴🧺🧑🎠📯✋🤝💇💨👩☁️🍎🍞🌧️👈🔵🍏🇮🇷🟡👇🍲🔥🦁🐐]/g,
      ''
    )
    .replace(/⟶/g, isKurdish ? ' دەبێتە ' : ' می‌شود ')
    .replace(/\+/g, isKurdish ? ' لەگەڵ ' : ' با ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The exact text that should be spoken for one item in one language scope. */
export function getSpokenText(item: StudioItem, scope: TtsLangScope): string {
  const fa = stripNonSpokenSymbols(item.faScript || item.script, false);
  const ku = item.kuScript ? stripNonSpokenSymbols(item.kuScript, true) : '';

  if (scope === 'ku') return ku || fa;
  if (scope === 'both') return ku ? `${fa}\n${ku}` : fa;
  return fa;
}
