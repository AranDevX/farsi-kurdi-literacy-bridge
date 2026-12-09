import { useState } from 'react';
import { createPortal } from 'react-dom';
import { StoryStageFrame, StoryVisuals } from '../components/StoryVisuals';
import { BLACK_CONSONANTS, RED_VOWELS, STORIES } from '../data/curriculum';
import { LETTER_LESSONS } from '../data/letterLessons';
import type { LangMode, LetterPreset } from '../types';
import { toPersianDigits } from '../utils/digits';

import coverHoopoe from '../assets/images/storybook_cover_hoopoe_1796084220563.jpg';

const COVER_HOOPOE_SRC = coverHoopoe;

/* ==================== صفحه ۱: خوش‌آمدگویی و انتخاب زبان ==================== */
interface Page1Props {
  lang: LangMode;
  onSetLang: (mode: LangMode) => void;
  onStart: () => void;
}

export function Page1Welcome({ lang, onSetLang, onStart }: Page1Props) {
  const [coverError, setCoverError] = useState(false);

  const langBtnClass = (m: LangMode) =>
    lang === m
      ? 'btn-3d p-3.5 rounded-2xl border-2 border-blue-500 bg-blue-50 text-blue-900 font-black text-base shadow-sm'
      : 'btn-3d p-3.5 rounded-2xl border-2 border-amber-200/80 bg-white text-slate-700 font-black text-base hover:bg-amber-50/40';

  return (
    <section className="book-page-enter space-y-5 text-center">
      <div className="notebook-paper rounded-[32px] p-5 sm:p-7 border-2 border-amber-200/90 shadow-lg space-y-5 overflow-hidden">
        {/* تصویر جلد کتاب داستان (هدهد دانا در دشت زاگرس) */}
        <div className="relative rounded-3xl overflow-hidden border-2 border-amber-200/80 shadow-md aspect-[16/9] max-h-60 mx-auto bg-gradient-to-b from-sky-100 via-amber-50 to-emerald-50 flex items-center justify-center">
          {!coverError ? (
            <img
              src={COVER_HOOPOE_SRC}
              alt="کتاب جادویی ترکیبات با هدهد دانا"
              referrerPolicy="no-referrer"
              onError={() => setCoverError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="text-6xl py-8">📚✨</div>
          )}
        </div>

        <div className="space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-800 [text-wrap:balance]">
            <span className="lang-fa block">سلام قهرمان کلاس اول!</span>
            <span className="lang-ku block text-emerald-700 text-xl sm:text-2xl mt-1">
              سڵاو پاڵەوانی پۆلی یەکەم!
            </span>
          </h2>
          <p className="lang-fa text-sm text-slate-600 font-semibold">
            بیا با هم خیلی ساده و مرحله‌به‌مرحله ترکیبات فارسی را یاد بگیریم.
          </p>
          <p className="lang-ku text-sm text-emerald-800 font-semibold">
            وەرە پێکەوە زۆر بە ئاسانی و هەنگاو بە هەنگاو لێکدانی پیتە فارسییەکان فێربین.
          </p>
        </div>

        {/* ۳ کارت بزرگ انتخاب زبان */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <button type="button" onClick={() => onSetLang('both')} className={langBtnClass('both')}>
            <div className="text-2xl mb-1">🇮🇷 ☀️</div>
            <div>فارسی + کوردی</div>
            <div className="text-[11px] font-bold text-blue-600 mt-0.5">پیشنهادی (دوزبانه)</div>
          </button>
          <button type="button" onClick={() => onSetLang('fa')} className={langBtnClass('fa')}>
            <div className="text-2xl mb-1">🇮🇷</div>
            <div>فقط فارسی</div>
          </button>
          <button type="button" onClick={() => onSetLang('ku')} className={langBtnClass('ku')}>
            <div className="text-2xl mb-1">☀️</div>
            <div>تەنها کوردی</div>
          </button>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="btn-3d w-full bg-gradient-to-l from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 border-indigo-900 text-white py-4 rounded-2xl font-black text-lg shadow-lg"
        >
          <span className="lang-fa">شروع یادگیری 🚀</span>
          <span className="lang-fa lang-ku mx-1">|</span>
          <span className="lang-ku">دەستپێکردن 🚀</span>
        </button>
      </div>
    </section>
  );
}

/* ==================== صفحه ۲: راز رنگ‌ها (تعاملی و صدادار) ==================== */
interface Page2Props {
  onPlaySample: (key: string) => void;
}

export function Page2ColorRules({ onPlaySample }: Page2Props) {
  const [popped, setPopped] = useState<string | null>(null);

  const tapCard = (id: string, audioKey: string) => {
    setPopped(id);
    onPlaySample(audioKey);
    window.setTimeout(() => setPopped((prev) => (prev === id ? null : prev)), 500);
  };

  return (
    <section className="book-page-enter space-y-4">
      <div className="text-center space-y-1">
        <h2 className="text-xl font-black text-slate-800">
          <span className="lang-fa">رازِ سه رنگِ جادویی!</span>
          <span className="lang-ku block text-emerald-700 text-lg">نهێنیی سێ ڕەنگە جادووییەکە!</span>
        </h2>
        <p className="text-xs font-bold text-slate-500">
          <span className="lang-fa">روی هر کارت بزن تا صدایش را بشنوی 🔊</span>
          <span className="lang-ku block text-emerald-700">دەست بنێ بە هەر کارتێکدا تا دەنگی ببیستی 🔊</span>
        </p>
      </div>

      <div className="space-y-3.5">
        {/* کارت قرمز */}
        <button
          type="button"
          onClick={() => tapCard('red', 'vow_a')}
          className={`w-full text-right bg-rose-50/95 hover:bg-rose-100/70 border-2 border-rose-200 rounded-3xl p-4 sm:p-5 flex items-center gap-4 shadow-sm transition-transform ${
            popped === 'red' ? 'anim-merge ring-4 ring-rose-200' : ''
          }`}
        >
          <div className="w-20 h-20 rounded-2xl bg-red-600 text-white font-black text-4xl flex items-center justify-center shadow shrink-0">
            آ ا
          </div>
          <div className="space-y-1 flex-1">
            <h3 className="text-base sm:text-lg font-black text-red-700">
              نشانه‌های قرمز (صدادار)
            </h3>
            <p className="lang-fa text-xs sm:text-sm text-slate-700 font-semibold leading-relaxed">
              این‌ها صدای بلند و آوازخوان دارند و به بقیه نشانه‌ها صدا می‌دهند.
            </p>
            <p className="lang-ku text-xs sm:text-sm text-emerald-900 font-semibold leading-relaxed">
              پیتە سوورەکان (دەنگدار): دەنگی بڵند و ئاوازیان هەیە و دەنگ دەدەن بە پیتەکانی تر.
            </p>
          </div>
        </button>

        {/* کارت سیاه */}
        <button
          type="button"
          onClick={() => tapCard('black', 'cons_b')}
          className={`w-full text-right bg-stone-50 hover:bg-stone-100/80 border-2 border-stone-300 rounded-3xl p-4 sm:p-5 flex items-center gap-4 shadow-sm transition-transform ${
            popped === 'black' ? 'anim-merge ring-4 ring-stone-300' : ''
          }`}
        >
          <div className="w-20 h-20 rounded-2xl bg-slate-900 text-white font-black text-4xl flex items-center justify-center shadow shrink-0">
            بـ ب
          </div>
          <div className="space-y-1 flex-1">
            <h3 className="text-base sm:text-lg font-black text-slate-900">
              نشانه‌های سیاه (کم‌صدا)
            </h3>
            <p className="lang-fa text-xs sm:text-sm text-slate-700 font-semibold leading-relaxed">
              صدای کوتاه و ساکن دارند مثل <strong>«بْ... بْ...»</strong> و برای خوانده شدن دست نشانه
              قرمز را می‌گیرند.
            </p>
            <p className="lang-ku text-xs sm:text-sm text-emerald-900 font-semibold leading-relaxed">
              پیتە ڕەشەکان (کەم‌دەنگ): دەنگی کورت و بێ‌جووڵەیان هەیە وەک «بْ...» و دەستی پیتی سوور
              دەگرن.
            </p>
          </div>
        </button>

        {/* کارت آبی */}
        <button
          type="button"
          onClick={() => tapCard('blue', 'comb_b_a')}
          className={`w-full text-right bg-sky-50/95 hover:bg-sky-100/70 border-2 border-sky-200 rounded-3xl p-4 sm:p-5 flex items-center gap-4 shadow-sm transition-transform ${
            popped === 'blue' ? 'anim-merge ring-4 ring-blue-200' : ''
          }`}
        >
          <div className="w-20 h-20 rounded-2xl bg-white border-[3px] border-blue-400 text-blue-700 font-black text-3xl flex flex-col items-center justify-center shadow shrink-0">
            <span className="baseline-text">با</span>
          </div>
          <div className="space-y-1 flex-1">
            <h3 className="text-base sm:text-lg font-black text-blue-700">
              ترکیبِ آبی (یک‌تکه روی خط زمینه)
            </h3>
            <p className="lang-fa text-xs sm:text-sm text-slate-700 font-semibold leading-relaxed">
              وقتی سیاه و قرمز دوست می‌شوند، یک ترکیبِ آبی می‌سازند که یک‌نفس خوانده می‌شود: مثل{' '}
              <strong>«با»</strong> و <strong>«آب»</strong>!
            </p>
            <p className="lang-ku text-xs sm:text-sm text-emerald-900 font-semibold leading-relaxed">
              کاتێک ڕەش و سوور هاوڕێ دەبن، پێکەوە دەبنە شین و بە یەک هەناسە دەخوێنرێنەوە: وەک «با» و
              «آب»!
            </p>
          </div>
        </button>
      </div>
    </section>
  );
}

/* ==================== صفحه ۳: انتخاب نشانه‌های درس ==================== */
interface Page3Props {
  activeReds: number[];
  activeBlacks: number[];
  onApplyPreset: (preset: LetterPreset) => void;
  onToggleRed: (id: number) => void;
  onToggleBlack: (id: number) => void;
  onOpenLab: (lessonId?: string) => void;
}

export function Page3LetterPicker({
  activeReds,
  activeBlacks,
  onApplyPreset,
  onToggleRed,
  onToggleBlack,
  onOpenLab,
}: Page3Props) {
  const [showAllConsonants, setShowAllConsonants] = useState(false);
  const visibleBlacks = showAllConsonants ? BLACK_CONSONANTS : BLACK_CONSONANTS.slice(0, 12);

  return (
    <section className="book-page-enter space-y-4">
      <div className="notebook-paper rounded-3xl p-4 sm:p-5 border-2 border-amber-200/80 shadow-sm space-y-4">
        <div className="text-center space-y-1">
          <h2 className="text-lg sm:text-xl font-black text-slate-800">
            <span className="lang-fa">امروز کدام نشانه‌ها را خوانده‌ایم؟</span>
            <span className="lang-ku block text-emerald-700 text-base">
              ئەمڕۆ کام پیتانەمان خوێندووە؟
            </span>
          </h2>
        </div>

        {/* کلاس کامل ۳۷ نشانه: صدا، شکل و کلمه */}
        <button
          type="button"
          onClick={() => onOpenLab()}
          className="btn-3d w-full bg-gradient-to-l from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 border-emerald-800 text-white py-3 px-3 rounded-2xl font-black text-sm sm:text-base shadow-lg flex items-center justify-center gap-2"
        >
          <span className="text-xl">🏫</span>
          <span className="lang-fa">کلاس ۳۷ نشانه — صدا، شکل و کلمه</span>
          <span className="lang-ku">پۆلی ٣٧ پیت — دەنگ، شێوە و وشە</span>
        </button>
        <p className="text-center text-[11px] font-bold text-slate-500 -mt-1">
          <span className="lang-fa">
            هر نشانه را جداگانه ببین، صدایش را بشنو و با یک کلمه یاد بگیر.
          </span>
          <span className="lang-ku block text-emerald-800">
            هەر پیتێک بە جیا ببینە، دەنگی ببیستە و بە وشەیەک فێری ببە.
          </span>
        </p>

        {/* درس تک‌به‌تک همه ۳۷ نشانه — با یک کلیک مستقیم باز می‌شود */}
        <div className="bg-amber-50/70 rounded-2xl p-3 border border-amber-200 space-y-2">
          <p className="text-xs font-black text-amber-900 text-center">
            📚 درس هر نشانه (هر ۳۷ نشانه) | وانەی هەر پیتێک
          </p>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {LETTER_LESSONS.map((lesson) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => onOpenLab(lesson.id)}
                className={`shrink-0 w-16 rounded-xl border-2 px-1 py-1.5 flex flex-col items-center gap-0.5 shadow-sm transition hover:-translate-y-0.5 ${
                  lesson.tone === 'red'
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-white border-slate-200 text-slate-800'
                }`}
                aria-label={`درس نشانه ${lesson.glyph}`}
              >
                <span className="text-2xl font-black leading-none baseline-text">
                  {lesson.glyph}
                </span>
                <span className="text-[10px] font-extrabold truncate w-full text-center text-slate-500">
                  {lesson.display}
                </span>
                <span className="text-sm leading-none" aria-hidden="true">
                  {lesson.word.emoji}
                </span>
              </button>
            ))}
          </div>
          <p className="text-[10px] font-bold text-amber-800/80 text-center">
            روی هر کارت بزن تا صدای نشانه، شکل‌هایش، ترکیب و کلمهٔ نمونه را ببینی.
          </p>
        </div>

        {/* دکمه‌های انتخاب سریع مطابق ترتیب کتاب فارسی اول */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onApplyPreset('lesson1')}
            className="px-3 py-1.5 rounded-2xl bg-amber-100 text-amber-950 border border-amber-300 text-xs font-black"
          >
            🌟 درس ۱: آ و ب
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset('toDal')}
            className="px-3 py-1.5 rounded-2xl bg-sky-100 text-sky-900 text-xs font-bold"
          >
            درس ۲: + اَ و د
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset('toSin')}
            className="px-3 py-1.5 rounded-2xl bg-blue-100 text-blue-900 text-xs font-bold"
          >
            درس ۳: + م و س
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset('toTe')}
            className="px-3 py-1.5 rounded-2xl bg-cyan-100 text-cyan-900 text-xs font-bold"
          >
            درس ۴: + او و ت
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset('toNun')}
            className="px-3 py-1.5 rounded-2xl bg-indigo-100 text-indigo-900 text-xs font-bold"
          >
            درس ۵: + ر و ن
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset('toZe')}
            className="px-3 py-1.5 rounded-2xl bg-purple-100 text-purple-900 text-xs font-bold"
          >
            درس ۶: + ای و ز
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset('all')}
            className="px-3 py-1.5 rounded-2xl bg-emerald-100 text-emerald-900 text-xs font-bold"
          >
            همه نشانه‌ها
          </button>
        </div>

        {/* ۶ نشانه قرمز */}
        <div className="bg-rose-50/75 rounded-2xl p-3 border border-rose-200 space-y-2">
          <p className="text-xs font-black text-red-700">
            🔴 نشانه‌های قرمز (صدادار) | پیتە سوورەکان:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {RED_VOWELS.map((r) => {
              const on = activeReds.includes(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onToggleRed(r.id)}
                  className={`btn-3d py-2 px-1 rounded-2xl text-xs sm:text-sm font-black ${
                    on
                      ? 'bg-red-600 text-white border-red-800 shadow'
                      : 'bg-white text-red-400 border-red-200'
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ۳۱ نشانه سیاه */}
        <div className="bg-stone-50/90 rounded-2xl p-3 border border-stone-200 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-black text-slate-800">
              ⚫ نشانه‌های سیاه (کم‌صدا) | پیتە ڕەشەکان:
            </p>
            <button
              type="button"
              onClick={() => setShowAllConsonants((v) => !v)}
              className="text-xs font-extrabold text-blue-600 underline"
            >
              {showAllConsonants ? 'نمایش خلاصه' : 'نمایش همه ۳۱ نشانه'}
            </button>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
            {visibleBlacks.map((b) => {
              const on = activeBlacks.includes(b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onToggleBlack(b.id)}
                  className={`btn-3d py-2 px-1 rounded-xl text-xs sm:text-sm font-black ${
                    on
                      ? 'bg-slate-900 text-white border-slate-700 shadow'
                      : 'bg-white text-slate-400 border-slate-200'
                  }`}
                >
                  {b.display}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ==================== صفحات ۴، ۵ و ۶: تئاتر داستانی ==================== */
interface StoryPageProps {
  storyIdx: number;
  sceneIdx: number;
  fullscreen: boolean;
  speakingKey: string | null;
  onSetScene: (sceneIdx: number) => void;
  onToggleFullscreen: () => void;
  onPlayAudio: (key: string) => void;
  onMiniQuiz: (isCorrect: boolean, questionKey: string, label: string) => void;
}

export function StoryPage({
  storyIdx,
  sceneIdx,
  fullscreen,
  speakingKey,
  onSetScene,
  onToggleFullscreen,
  onPlayAudio,
  onMiniQuiz,
}: StoryPageProps) {
  const story = STORIES[storyIdx];
  const scene = story.scenes[sceneIdx];

  const sceneDots = (
    <div className="flex items-center gap-2">
      {story.scenes.map((sc, i) => (
        <button
          key={sc.key}
          type="button"
          onClick={() => onSetScene(i)}
          aria-label={`صحنه ${toPersianDigits(i + 1)}`}
          className={`w-3 h-3 rounded-full transition ${
            i === sceneIdx ? 'bg-blue-600 scale-125' : 'bg-slate-300'
          }`}
        />
      ))}
    </div>
  );

  if (fullscreen) {
    return createPortal(
      <div
        className="story-cinema-portal"
        role="dialog"
        aria-modal="true"
        aria-label={`${story.title} - حالت سینمای افقی`}
      >
        {/* نوار بالای سینمای افقی */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-3 sm:px-4 py-1.5 sm:py-2 bg-white/95 border-b border-amber-200/80 shadow-sm">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base sm:text-lg">🎬</span>
            <h2 className="text-xs sm:text-base font-black text-slate-800 truncate">
              {story.title} ({toPersianDigits(sceneIdx + 1)}/{toPersianDigits(story.scenes.length)})
            </h2>
          </div>
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 border-b-2 border-rose-800 text-white text-xs sm:text-sm font-black whitespace-nowrap shrink-0"
          >
            ✖ خروج از تمام‌صفحه
          </button>
        </div>

        {/* چیدمان ۲ ستونه افقی استاندارد — بدون بریدگی حتی روی گوشی افقی ۳۹۰px */}
        <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-[1.15fr_1fr] landscape:grid-cols-[1.15fr_1fr] gap-3 sm:gap-5 p-3 sm:p-5 max-w-6xl w-full mx-auto items-stretch">
          {/* ستون صحنه انیمیشن */}
          <div className="min-h-[190px] flex items-stretch">
            <StoryStageFrame cinema>
              <StoryVisuals
                key={scene.key}
                sceneKey={scene.key}
                onMiniQuiz={(isCorrect, key) =>
                  onMiniQuiz(
                    isCorrect,
                    `${story.id}:${key}`,
                    `${story.title} — ${scene.fa.slice(0, 28)}`
                  )
                }
              />
            </StoryStageFrame>
          </div>

          {/* ستون متن دوزبانه + پخش صدا + کنترل صحنه‌ها */}
          <div className="notebook-paper rounded-3xl p-3 sm:p-5 border-2 border-amber-200 shadow-lg flex flex-col justify-between gap-2.5 sm:gap-4 min-h-0">
            <div className="space-y-1.5 sm:space-y-3 text-center my-auto">
              <p className="lang-fa text-sm sm:text-lg lg:text-xl font-black text-slate-800 leading-snug sm:leading-relaxed">
                {scene.fa}
              </p>
              <p className="lang-ku text-xs sm:text-base lg:text-lg font-bold text-emerald-800 leading-snug sm:leading-relaxed">
                {scene.ku}
              </p>
            </div>

            <div className="space-y-2 sm:space-y-3 shrink-0">
              <button
                type="button"
                onClick={() => onPlayAudio(scene.key)}
                className={`btn-3d w-full bg-amber-500 hover:bg-amber-600 border-orange-700 text-white py-2 sm:py-2.5 rounded-2xl font-black text-xs sm:text-base shadow ${
                  speakingKey === scene.key ? 'speaking-wave' : ''
                }`}
              >
                🔊 پخش صدای داستان
              </button>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={sceneIdx === 0}
                  onClick={() => sceneIdx > 0 && onSetScene(sceneIdx - 1)}
                  className={`px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-extrabold text-xs ${
                    sceneIdx === 0 ? 'opacity-40' : ''
                  }`}
                >
                  صحنه قبل
                </button>
                {sceneDots}
                <button
                  type="button"
                  disabled={sceneIdx === story.scenes.length - 1}
                  onClick={() => sceneIdx < story.scenes.length - 1 && onSetScene(sceneIdx + 1)}
                  className={`px-3 py-1.5 rounded-xl bg-blue-100 text-blue-800 font-extrabold text-xs ${
                    sceneIdx === story.scenes.length - 1 ? 'opacity-40' : ''
                  }`}
                >
                  صحنه بعد
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  return (
    <section className="book-page-enter">
      <div
        className={`notebook-paper rounded-[28px] p-4 sm:p-5 border-2 ${story.borderClass} shadow-lg space-y-4`}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-slate-800">
            {story.title} ({toPersianDigits(sceneIdx + 1)}/{toPersianDigits(story.scenes.length)})
          </h2>
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="px-3 py-1.5 rounded-xl bg-indigo-100 hover:bg-indigo-200 text-indigo-800 text-xs font-extrabold whitespace-nowrap shrink-0"
          >
            🔄 حالت افقی / تمام‌صفحه
          </button>
        </div>

        <StoryStageFrame>
          <StoryVisuals
            key={scene.key}
            sceneKey={scene.key}
            onMiniQuiz={(isCorrect, key) =>
              onMiniQuiz(
                isCorrect,
                `${story.id}:${key}`,
                `${story.title} — ${scene.fa.slice(0, 28)}`
              )
            }
          />
        </StoryStageFrame>

        <div className="space-y-2 text-center px-1">
          <p className="lang-fa text-sm sm:text-base font-bold text-slate-800 leading-relaxed">
            {scene.fa}
          </p>
          <p className="lang-ku text-xs sm:text-sm font-bold text-emerald-800 leading-relaxed">
            {scene.ku}
          </p>
        </div>

        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => onPlayAudio(scene.key)}
            className={`btn-3d w-full sm:w-64 bg-amber-500 hover:bg-amber-600 border-orange-700 text-white py-2.5 rounded-2xl font-black text-sm shadow ${
              speakingKey === scene.key ? 'speaking-wave' : ''
            }`}
          >
            🔊 پخش صدای داستان
          </button>

          <div className="w-full flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={sceneIdx === 0}
              onClick={() => sceneIdx > 0 && onSetScene(sceneIdx - 1)}
              className={`px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-extrabold text-xs ${
                sceneIdx === 0 ? 'opacity-40' : ''
              }`}
            >
              صحنه قبل
            </button>
            {sceneDots}
            <button
              type="button"
              disabled={sceneIdx === story.scenes.length - 1}
              onClick={() => sceneIdx < story.scenes.length - 1 && onSetScene(sceneIdx + 1)}
              className={`px-4 py-2 rounded-xl bg-blue-100 text-blue-800 font-extrabold text-xs ${
                sceneIdx === story.scenes.length - 1 ? 'opacity-40' : ''
              }`}
            >
              صحنه بعد
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
