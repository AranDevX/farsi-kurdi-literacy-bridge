import {
  BLACK_CONSONANTS,
  RED_VOWELS,
  STORIES,
  TABLE_INTRO_SCRIPT,
  WORD_BANK,
  getComboKey,
  makeCombo,
} from '../data/curriculum';
import { LETTER_LESSONS_BY_ID } from '../data/letterLessons';
import type { StudioItem, StudioTab } from '../types';

export const STUDIO_TABS: StudioTab[] = ['stories', 'letters', 'combos', 'words'];

/**
 * Full-sentence teaching clip for one letter: names the letter, models its
 * sound and puts it inside the example word. Kept next to its letter item so
 * the teacher studio lists them together.
 */
function lessonItem(id: string): StudioItem | null {
  const lesson = LETTER_LESSONS_BY_ID[id];
  if (!lesson?.lessonKey) return null;
  return {
    key: lesson.lessonKey,
    title: `درس نشانه «${lesson.glyph}»`,
    script: `${lesson.sentenceFa}\n${lesson.sentenceKu}`,
    faScript: lesson.sentenceFa,
    kuScript: lesson.sentenceKuTts ?? lesson.sentenceKu,
  };
}

/**
 * Builds the full list of spoken items for a studio tab.
 *
 * Kept in a standalone module (instead of inside the modal) so the offline
 * audio-generation script and the teacher studio always use exactly the same
 * keys, titles and scripts.
 */
export function getStudioItemsByTab(
  targetTab: StudioTab,
  reds: number[] = RED_VOWELS.map((v) => v.id),
  blacks: number[] = BLACK_CONSONANTS.map((c) => c.id)
): StudioItem[] {
  const items: StudioItem[] = [];

  if (targetTab === 'stories') {
    items.push({
      key: TABLE_INTRO_SCRIPT.key,
      title: `📊 ${TABLE_INTRO_SCRIPT.title}`,
      script: `${TABLE_INTRO_SCRIPT.fa}\n${TABLE_INTRO_SCRIPT.ku}`,
      faScript: TABLE_INTRO_SCRIPT.fa,
      kuScript: TABLE_INTRO_SCRIPT.ku,
    });
    STORIES.forEach((st) =>
      st.scenes.forEach((sc, i) =>
        items.push({
          key: sc.key,
          title: `${st.title} - صحنه ${i + 1}`,
          script: `${sc.fa}\n${sc.ku}`,
          faScript: sc.fa,
          kuScript: sc.ku,
        })
      )
    );
  } else if (targetTab === 'letters') {
    reds.forEach((rId) => {
      const r = RED_VOWELS[rId];
      items.push({
        key: `vow_${r.code}`,
        title: `نشانه قرمز «${r.label}»`,
        script: `${r.speech}\nپیتی سووری ${r.speech}`,
        faScript: r.speech,
        kuScript: `پیتی سووری ${r.speech}`,
      });
      const lesson = lessonItem(`vow_${r.code}`);
      if (lesson) items.push(lesson);
    });
    blacks.forEach((bId) => {
      const b = BLACK_CONSONANTS[bId];
      items.push({
        key: `cons_${b.code}`,
        title: `نشانه سیاه «${b.display}»`,
        script: `${b.pure}\nدەنگی پیتی ڕەشی ${b.pure}`,
        faScript: b.pure,
        kuScript: `دەنگی پیتی ڕەشی ${b.pure}`,
        recommendHumanRecording: true,
      });
      const lesson = lessonItem(`cons_${b.code}`);
      if (lesson) items.push(lesson);
    });
  } else if (targetTab === 'combos') {
    blacks.forEach((bId) => {
      reds.forEach((rId) => {
        const b = BLACK_CONSONANTS[bId];
        const r = RED_VOWELS[rId];
        const cv = makeCombo(bId, rId, 'cv');
        const vc = makeCombo(bId, rId, 'vc');
        const cvFa = `${b.pure} با ${r.speech} می‌شه: ${cv}!`;
        const cvKu = `${b.pure} لەگەڵ ${r.speech} دەبێتە: ${cv}!`;
        const vcFa = `${r.speech} با ${b.pure} می‌شه: ${vc}!`;
        const vcKu = `${r.speech} لەگەڵ ${b.pure} دەبێتە: ${vc}!`;
        items.push({
          key: getComboKey(bId, rId, 'cv'),
          title: `ترکیب «${cv}»`,
          script: `${cvFa}\n${cvKu}`,
          faScript: cvFa,
          kuScript: cvKu,
        });
        items.push({
          key: getComboKey(bId, rId, 'vc'),
          title: `ترکیب «${vc}»`,
          script: `${vcFa}\n${vcKu}`,
          faScript: vcFa,
          kuScript: vcKu,
        });
      });
    });
  } else if (targetTab === 'words') {
    WORD_BANK.forEach((w) =>
      items.push({
        key: w.key,
        title: `کلمه «${w.word}» ${w.emoji}`,
        script: `${w.word} — کوردی: ${w.ku}`,
        faScript: `${w.word}`,
        kuScript: `${w.word}، بە کوردی دەبێتە ${w.ku}`,
      })
    );
  }

  return items;
}

export function getAllStudioItems(
  reds: number[] = RED_VOWELS.map((v) => v.id),
  blacks: number[] = BLACK_CONSONANTS.map((c) => c.id)
): StudioItem[] {
  return STUDIO_TABS.flatMap((tab) => getStudioItemsByTab(tab, reds, blacks));
}
