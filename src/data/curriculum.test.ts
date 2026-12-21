import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLACK_CONSONANTS,
  PAGE_TITLES,
  PARENT_GUIDES,
  RED_VOWELS,
  STORIES,
  TABLE_INTRO_SCRIPT,
  TOTAL_PAGES,
  WORD_BANK,
  getComboKey,
  getFilteredWordsForSelection,
  getRedHeaderLabel,
  makeCombo,
} from './curriculum';
import { LETTER_LESSONS_BY_ID } from './letterLessons';
import {
  getScopedAudioKey,
  isPureConsonantClip,
  resolveAudioClip,
} from '../utils/ttsPrompts';
import { getStudioItemsByTab } from '../utils/studioItems';

test('curriculum defines 13 pages with matching bilingual parent guides', () => {
  assert.equal(TOTAL_PAGES, 13);
  assert.equal(PAGE_TITLES.length, 13);
  assert.equal(PARENT_GUIDES.length, 13);
  assert.equal(PAGE_TITLES[10], 'با پوینتر بساز!');
  PARENT_GUIDES.forEach((tip) => {
    assert.ok(tip.fa.length > 10);
    assert.ok(tip.ku.length > 10);
  });
});

test('curriculum defines 6 red vowels, 31 black consonants, and bilingual table intro', () => {
  assert.equal(RED_VOWELS.length, 6);
  assert.equal(BLACK_CONSONANTS.length, 31);
  assert.equal(RED_VOWELS[0].label, 'آ ا');
  assert.equal(BLACK_CONSONANTS[0].display, 'بـ ب');
  assert.equal(BLACK_CONSONANTS[0].pure, 'بْ');
  assert.ok(TABLE_INTRO_SCRIPT.fa.includes('جدول'));
  assert.ok(TABLE_INTRO_SCRIPT.ku.includes('خشتە'));
});

test('official textbook order and forms: چ before ژ and vowel اِ includes final ـه', () => {
  // کتاب فارسی اول: درس ۱۴ «هـ ـهـ ـه ه» و «چـ چ»؛ درس ۱۵ «ژ»
  assert.deepEqual(
    BLACK_CONSONANTS.slice(19, 22).map((b) => b.char),
    ['ه', 'چ', 'ژ']
  );
  assert.deepEqual(
    BLACK_CONSONANTS.map((b) => b.id),
    BLACK_CONSONANTS.map((_, i) => i)
  );
  assert.equal(BLACK_CONSONANTS[20].code, 'ch');
  assert.equal(BLACK_CONSONANTS[21].code, 'zh');

  // کتاب فارسی اول، درس ۷: «اِ ـِ (ـه) ه»
  assert.equal(RED_VOWELS[4].label, 'اِ ـِ (ـه) ه');
  assert.equal(RED_VOWELS[4].final, 'ـه');
  assert.equal(getRedHeaderLabel(4, 'cv'), 'ـِ (ـه)');
  assert.equal(getRedHeaderLabel(4, 'vc'), 'اِ');
  assert.equal(getRedHeaderLabel(1, 'cv'), 'ـَ');

  const ehForms = LETTER_LESSONS_BY_ID.vow_eh.forms.map((f) => f.value);
  assert.ok(ehForms.includes('ـه'));
  assert.ok(ehForms.includes('ه'));
});

test('two-way combination generator preserves strict official textbook orthography', () => {
  // Black + Red (cv): بـ + ا = با
  assert.equal(makeCombo(0, 0, 'cv'), 'با');
  assert.equal(getComboKey(0, 0, 'cv'), 'comb_b_a');

  // Connecting consonant + short vowel uses non-final form with diacritic on base letter (نگارش ص ۴۲): بَـ
  assert.equal(makeCombo(0, 1, 'cv'), 'ب\u064Eـ');
  assert.equal(makeCombo(2, 1, 'cv'), 'م\u064Eـ');
  assert.equal(makeCombo(19, 1, 'cv'), 'ه\u064Eـ');

  // Non-connecting consonant + short vowel has no tatweel: دَ
  assert.equal(makeCombo(1, 1, 'cv'), 'د\u064E');

  // Red + Black (vc): آ + ب = آب
  assert.equal(makeCombo(0, 0, 'vc'), 'آب');
  assert.equal(getComboKey(0, 0, 'vc'), 'comb_a_b');

  // Red + Black with ای vowel: ای + ن = این
  assert.equal(makeCombo(6, 3, 'vc'), 'این');
});

test('official textbook alignment: Lesson 1 uses آب، بابا and Story 1 uses آهو instead of آلو', () => {
  const words = getFilteredWordsForSelection([0], [0]).map((w) => w.word);
  assert.deepEqual(words, ['آب', 'بابا']);

  const story1Scene5 = STORIES[0].scenes[4];
  assert.ok(story1Scene5.fa.includes('آهو'));
  assert.ok(!story1Scene5.fa.includes('آلو'));
  assert.ok(story1Scene5.ku.includes('ئاسک'));

  assert.ok(WORD_BANK.some((w) => w.word === 'آهو' && w.ku === 'ئاسک'));
  assert.ok(!WORD_BANK.some((w) => w.word === 'آلو'));
});

test('all 3 stories total 19 bilingual scenes', () => {
  const totalScenes = STORIES.reduce((sum, s) => sum + s.scenes.length, 0);
  assert.equal(totalScenes, 19);
  STORIES.forEach((st) => {
    st.scenes.forEach((sc) => {
      assert.ok(sc.fa.length > 5);
      assert.ok(sc.ku.length > 5);
    });
  });
});

test('audio catalog covers every story, letter, combo and word with unique keys', () => {
  const stories = getStudioItemsByTab('stories');
  const letters = getStudioItemsByTab('letters');
  const combos = getStudioItemsByTab('combos');
  const words = getStudioItemsByTab('words');

  assert.equal(stories.length, 20);
  assert.equal(letters.length, 6 + 31 + 37);
  assert.equal(combos.length, 31 * 6 * 2);
  assert.equal(words.length, 31);

  const lessons = letters.filter((item) => item.key.startsWith('lesson_'));
  assert.equal(lessons.length, 37);
  lessons.forEach((item) => {
    assert.ok(item.faScript && item.faScript.length > 12, `${item.key} needs a Persian sentence`);
    assert.ok(item.kuScript && item.kuScript.length > 12, `${item.key} needs a Kurdish sentence`);
  });

  const all = [...stories, ...letters, ...combos, ...words];
  const keys = all.map((item) => item.key);
  assert.equal(new Set(keys).size, keys.length, 'studio keys must be unique');

  // Regression: «اَ» + «ی» and «آ» + «ع» used to collide on "comb_aey".
  assert.ok(keys.includes('comb_ae_y'));
  assert.ok(keys.includes('comb_a_ey'));
  assert.ok(!keys.includes('comb_aey'));
});

test('scoped audio resolution prefers the requested language and falls back safely', () => {
  assert.equal(isPureConsonantClip('cons_b'), true);
  assert.equal(isPureConsonantClip('comb_ba'), false);

  assert.equal(getScopedAudioKey('comb_ba', 'fa'), 'comb_ba');
  assert.equal(getScopedAudioKey('comb_ba', 'ku'), 'comb_ba__ku');
  assert.equal(getScopedAudioKey('comb_ba', 'both'), 'comb_ba__both');

  const clips = {
    comb_ba: 'data:audio/mpeg;base64,FA',
    comb_ba__ku: 'data:audio/mpeg;base64,KU',
  };
  assert.equal(resolveAudioClip(clips, 'comb_ba', 'fa'), 'data:audio/mpeg;base64,FA');
  assert.equal(resolveAudioClip(clips, 'comb_ba', 'ku'), 'data:audio/mpeg;base64,KU');
  assert.equal(resolveAudioClip(clips, 'comb_ba', 'both'), 'data:audio/mpeg;base64,FA');
});


