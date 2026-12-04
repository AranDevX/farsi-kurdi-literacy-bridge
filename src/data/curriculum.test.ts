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
  makeCombo,
} from './curriculum';
import {
  VOICE_OPTIONS,
  buildTtsPayload,
  getScopedAudioKey,
  isPureConsonantClip,
  resolveAudioClip,
} from '../utils/ttsPrompts';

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

test('two-way combination generator preserves strict official textbook orthography', () => {
  // Black + Red (cv): بـ + ا = با
  assert.equal(makeCombo(0, 0, 'cv'), 'با');
  assert.equal(getComboKey(0, 0, 'cv'), 'comb_ba');

  // Connecting consonant + short vowel uses non-final form with diacritic on base letter (نگارش ص ۴۲): بَـ
  assert.equal(makeCombo(0, 1, 'cv'), 'ب\u064Eـ');
  assert.equal(makeCombo(2, 1, 'cv'), 'م\u064Eـ');
  assert.equal(makeCombo(19, 1, 'cv'), 'ه\u064Eـ');

  // Non-connecting consonant + short vowel has no tatweel: دَ
  assert.equal(makeCombo(1, 1, 'cv'), 'د\u064E');

  // Red + Black (vc): آ + ب = آب
  assert.equal(makeCombo(0, 0, 'vc'), 'آب');
  assert.equal(getComboKey(0, 0, 'vc'), 'comb_ab');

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

test('TTS prompt builder supports all 5 voices, Sorani Kurdish, Bilingual, and scoped audio resolution', () => {
  assert.equal(VOICE_OPTIONS.length, 5);
  assert.deepEqual(
    VOICE_OPTIONS.map((v) => v.id),
    ['Kore', 'Zephyr', 'Charon', 'Puck', 'Fenrir']
  );

  assert.equal(isPureConsonantClip('cons_b'), true);
  assert.equal(isPureConsonantClip('comb_ba'), false);

  const kuPayload = buildTtsPayload(
    {
      key: 'story_mix_4',
      title: 'Test',
      script: 'آ + ب ⟶ آب 💧',
      faScript: 'آ + ب ⟶ آب 💧',
      kuScript: 'آ + ب ⟶ آب 💧 (ئاو)',
    },
    'Fenrir',
    'ku'
  );
  assert.equal(kuPayload.voiceName, 'Fenrir');
  assert.ok(kuPayload.text.includes('ئاو'));
  assert.ok(kuPayload.text.includes('دەبێتە'));
  assert.ok(!kuPayload.text.includes('💧'));
  assert.ok(kuPayload.style.includes('Sorani'));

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

test('server quota parser distinguishes daily quota exhaustion from short per-minute limits', async () => {
  const { parseGeminiQuotaError } = await import('../utils/quotaError');

  const dailySample =
    'RESOURCE_EXHAUSTED: GenerateRequestsPerDayPerProjectPerModel-FreeTier, retryDelay: "43200s"';
  const zeroLimitSample = '429 RESOURCE_EXHAUSTED: quota exceeded, limit: 0, retryDelay: "60s"';
  const rpmSample =
    'RESOURCE_EXHAUSTED: GenerateRequestsPerMinutePerProjectPerModel-FreeTier, Please retry in 49.2s';
  const generic429Sample = '429 RESOURCE_EXHAUSTED: Quota exceeded for quota metric';

  const parsedDaily = parseGeminiQuotaError(dailySample);
  assert.equal(parsedDaily.isRateLimited, true);
  assert.equal(parsedDaily.quotaType, 'daily');
  assert.equal(parsedDaily.retryAfterSec, null);

  const parsedZero = parseGeminiQuotaError(zeroLimitSample);
  assert.equal(parsedZero.quotaType, 'daily');
  assert.equal(parsedZero.retryAfterSec, null);

  const parsedRpm = parseGeminiQuotaError(rpmSample);
  assert.equal(parsedRpm.isRateLimited, true);
  assert.equal(parsedRpm.quotaType, 'rpm');
  assert.equal(parsedRpm.retryAfterSec, 52);

  const parsedGeneric = parseGeminiQuotaError(generic429Sample);
  assert.equal(parsedGeneric.quotaType, 'daily');
  assert.equal(parsedGeneric.retryAfterSec, null);
});


