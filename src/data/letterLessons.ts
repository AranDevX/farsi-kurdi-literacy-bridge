import type { LetterLesson } from '../types';
import { BLACK_CONSONANTS, RED_VOWELS } from './curriculum';

/**
 * Every spoken/visual piece of the 37-letter teaching lab.
 *
 * The Persian side follows first-grade pedagogy: a consonant is introduced
 * with its *pure* (sokun) sound — «بْ» not «بِ» — and then heard inside a
 * familiar word. Red (vowel) letters are introduced with their long/short
 * sound and one easy word.
 *
 * `lessonKey` points at the future full-sentence clip (generated later); when
 * that clip is missing the lab falls back to: letter sound → combo → word.
 */

interface ConsonantWord {
  fa: string;
  ku: string;
  emoji: string;
  key?: string;
}

const CONSONANT_WORDS: Record<string, ConsonantWord> = {
  b: { fa: 'بابا', ku: 'باوک', emoji: '👨', key: 'word_baba' },
  d: { fa: 'دست', ku: 'دەست', emoji: '✋', key: 'word_dast' },
  m: { fa: 'مادر', ku: 'دایک', emoji: '👩', key: 'word_madar' },
  s: { fa: 'سیب', ku: 'سێو', emoji: '🍏', key: 'word_sib' },
  t: { fa: 'تاب', ku: 'جۆلانێ', emoji: '🎠', key: 'word_tab' },
  r: { fa: 'روباه', ku: 'ڕێوی', emoji: '🦊' },
  n: { fa: 'نان', ku: 'نان', emoji: '🍞', key: 'word_nan' },
  z: { fa: 'زرد', ku: 'زەرد', emoji: '🟡', key: 'word_zard' },
  sh: { fa: 'شیر', ku: 'شێر', emoji: '🦁', key: 'word_shir' },
  y: { fa: 'یاس', ku: 'یاس', emoji: '🌼' },
  k: { fa: 'کفش', ku: 'پێڵاو', emoji: '👟' },
  v: { fa: 'ورزش', ku: 'وەرزش', emoji: '🏃' },
  p: { fa: 'پروانه', ku: 'پەپوولە', emoji: '🦋' },
  g: { fa: 'گل', ku: 'گوڵ', emoji: '🌸' },
  f: { fa: 'فیل', ku: 'فیل', emoji: '🐘' },
  kh: { fa: 'خرگوش', ku: 'کەروێشک', emoji: '🐇' },
  q: { fa: 'قاشق', ku: 'کەوچک', emoji: '🥄' },
  l: { fa: 'لاله', ku: 'لالە', emoji: '🌷' },
  j: { fa: 'جوجه', ku: 'جووجە', emoji: '🐤' },
  h: { fa: 'هدهد', ku: 'هەدهەد', emoji: '🐦' },
  zh: { fa: 'ژاله', ku: 'ژالە', emoji: '🌧️' },
  ch: { fa: 'چای', ku: 'چا', emoji: '🍵' },
  sd: { fa: 'صابون', ku: 'سابوون', emoji: '🧼' },
  zl: { fa: 'ذرت', ku: 'گەنمەشامی', emoji: '🌽' },
  ey: { fa: 'عینک', ku: 'چاوێلکە', emoji: '👓' },
  se: { fa: 'مثلث', ku: 'سێگۆشە', emoji: '🔺' },
  he: { fa: 'حلزون', ku: 'لوولپێچ', emoji: '🐌' },
  zd: { fa: 'حوض', ku: 'حەوز', emoji: '💦' },
  ta: { fa: 'طوطی', ku: 'توتی', emoji: '🦜' },
  gh: { fa: 'غاز', ku: 'قاز', emoji: '🦢' },
  za: { fa: 'ظرف', ku: 'قاپ', emoji: '🍽️' },
};

interface VowelLessonData {
  glyph: string;
  word: ConsonantWord;
  forms: { label: string; value: string }[];
}

const VOWEL_LESSONS: Record<string, VowelLessonData> = {
  a: {
    glyph: 'آ',
    word: { fa: 'آب', ku: 'ئاو', emoji: '💧', key: 'word_ab' },
    forms: [
      { label: 'آغاز', value: 'آ' },
      { label: 'در پیوند', value: 'ا' },
      { label: 'پایان', value: 'ـا' },
    ],
  },
  ae: {
    glyph: 'اَ',
    word: { fa: 'اَسب', ku: 'ئەسپ', emoji: '🐴', key: 'word_asb' },
    forms: [
      { label: 'آغاز', value: 'اَ' },
      { label: 'در پیوند', value: 'ـَ' },
    ],
  },
  oo: {
    glyph: 'او',
    word: { fa: 'توت', ku: 'توو', emoji: '🍇', key: 'word_toot' },
    forms: [
      { label: 'آغاز', value: 'او' },
      { label: 'در پیوند', value: 'و' },
    ],
  },
  ee: {
    glyph: 'ای',
    word: { fa: 'سیب', ku: 'سێو', emoji: '🍏', key: 'word_sib' },
    forms: [
      { label: 'آغاز', value: 'ای' },
      { label: 'در پیوند', value: 'یـ' },
      { label: 'پایان', value: 'ی' },
    ],
  },
  eh: {
    glyph: 'اِ',
    word: { fa: 'اِمروز', ku: 'ئەمڕۆ', emoji: '☀️' },
    forms: [
      { label: 'آغاز', value: 'اِ' },
      { label: 'در پیوند', value: 'ـِ' },
    ],
  },
  oh: {
    glyph: 'اُ',
    word: { fa: 'اُردک', ku: 'مراوی', emoji: '🦆' },
    forms: [
      { label: 'آغاز', value: 'اُ' },
      { label: 'در پیوند', value: 'ـُ' },
    ],
  },
};

const consonantLessons: LetterLesson[] = BLACK_CONSONANTS.map((b) => {
  const word = CONSONANT_WORDS[b.code];
  const forms: { label: string; value: string }[] = [
    { label: 'آغاز / میان', value: b.nonFinal },
    { label: 'پایان', value: b.final },
    { label: 'تنها', value: b.char },
  ].filter((f, i, arr) => arr.findIndex((x) => x.value === f.value) === i);
  if (forms.length === 1) {
    forms[0] = { label: 'همه‌جا (غیرچسبان)', value: b.char };
  }

  return {
    id: `cons_${b.code}`,
    tone: 'black',
    code: b.code,
    glyph: b.char,
    display: b.display,
    sound: b.pure,
    soundLabel: 'صدای ساکن',
    forms,
    word,
    letterKey: `cons_${b.code}`,
    comboKey: `comb_${b.code}_a`,
    comboLabel: `ترکیب با «ا»`,
    lessonKey: `lesson_cons_${b.code}`,
    sentenceFa: `این نشانهٔ «${b.char}» است. صدای آن «${b.pure}» است؛ مثل «${word.fa}».`,
    // Naming an isolated consonant makes Sorani G2P insert a vowel ("ب" -> "bi"),
    // so the Kurdish sentence points at the letter inside the example word.
    sentenceKu: `ئەمە پیتێکی ڕەشە. لە وشەی «${word.fa}»دا دەبیسترێت؛ بە کوردی دەبێتە «${word.ku}».`,
  };
});

const vowelLessons: LetterLesson[] = RED_VOWELS.map((r) => {
  const data = VOWEL_LESSONS[r.code];
  return {
    id: `vow_${r.code}`,
    tone: 'red',
    code: r.code,
    glyph: data.glyph,
    display: r.label,
    sound: r.speech,
    soundLabel: 'صدای نشانه',
    forms: data.forms,
    word: data.word,
    letterKey: `vow_${r.code}`,
    comboKey: `comb_b_${r.code}`,
    comboLabel: 'ترکیب با «ب»',
    lessonKey: `lesson_vow_${r.code}`,
    sentenceFa: `این نشانهٔ «${data.glyph}» است. صدای آن «${r.speech}» است؛ مثل «${data.word.fa}».`,
    sentenceKu: `ئەمە پیتی «${data.glyph}»ە. دەنگی «${r.speech}»ە؛ وەک «${data.word.fa}» کە بە کوردی دەبێتە «${data.word.ku}».`,
  };
});

export const LETTER_LESSONS: LetterLesson[] = [...vowelLessons, ...consonantLessons];

export const LETTER_LESSONS_BY_ID: Record<string, LetterLesson> = Object.fromEntries(
  LETTER_LESSONS.map((lesson) => [lesson.id, lesson])
);
